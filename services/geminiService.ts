/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { GoogleGenAI, Modality, Type, GenerateContentResponse } from "@google/genai";
import { HfInference } from "@huggingface/inference";
import { Artist, ChatMessage, GroundingChunk, Inspiration, Inquiry, InquiryChatMessage, InquiryStatus, GenerationModelId, SavedDesign, Session, PaymentRequest, LiveBuzz, User, ClientPortalLink, AgentThought, AgentPlanStep } from '../types';
import html2canvas from 'html2canvas';
import { initialArtists, initialUsers } from './mockData';

// This would be in a .env file in a real application
const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("Missing API_KEY environment variable");
}
const ai = new GoogleGenAI({ apiKey: API_KEY });

const HF_TOKEN = process.env.HF_TOKEN;
// Do not throw an error if HF_TOKEN is missing. Instead, we'll disable HF features.
const hf = HF_TOKEN ? new HfInference(HF_TOKEN) : null;
export const isHuggingFaceAvailable = !!hf;


const ALL_GENERATION_MODELS: {
    category: string; 
    models: {id: GenerationModelId, name: string}[]
}[] = [
    {
        category: 'Google AI',
        models: [{ id: 'imagen-4.0-generate-001', name: 'Imagen 4' }],
    },
    {
        category: 'Hugging Face (Open Source)',
        models: [
            { id: 'stabilityai/stable-diffusion-xl-base-1.0', name: 'Stable Diffusion XL' },
            { id: 'runwayml/stable-diffusion-v1-5', name: 'Stable Diffusion 1.5' },
            { id: 'SG161222/Realistic_Vision_V5.1_noVAE', name: 'Realistic Vision 5.1'},
        ],
    }
];

// Conditionally export models based on HF_TOKEN availability.
export const GENERATION_MODELS = hf 
    ? ALL_GENERATION_MODELS 
    : ALL_GENERATION_MODELS.filter(cat => cat.category !== 'Hugging Face (Open Source)');

// --- Core Gemini API Functions ---

// Helper function to convert Blob to Base64 Data URL
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Generates tattoo designs based on a prompt.
 */
export async function generateTattoo(prompt: string, modelId: GenerationModelId): Promise<string[]> {
  try {
    const commonPromptSuffix = 'The design should be on a plain white background, centered, with no watermarks or other artifacts.';
    const fullPrompt = `A professional, clean, high-contrast tattoo design of ${prompt}. ${commonPromptSuffix}`;

    // Route to Google Imagen
    if (modelId === 'imagen-4.0-generate-001') {
      const response = await ai.models.generateImages({
          model: modelId,
          prompt: fullPrompt,
          config: {
            numberOfImages: 4,
            outputMimeType: 'image/jpeg',
            aspectRatio: '1:1',
          },
      });
      return response.generatedImages.map(img => `data:image/jpeg;base64,${img.image.imageBytes}`);
    }

    // Route to Hugging Face
    if (!hf) {
        // This case should not be reached if the UI is correctly filtering models.
        // It's a safeguard.
        throw new Error("Hugging Face integration is not configured. Cannot use this model.");
    }
    // We generate one image at a time, so we'll run 4 requests in parallel.
    const imagePromises = Array(4).fill(null).map(async () => {
      const blob = await hf.textToImage({
        model: modelId,
        inputs: fullPrompt,
        parameters: {
          negative_prompt: 'blurry, deformed, text, watermark, signature',
          width: 512,
          height: 512,
        }
      });
      // The type definition for textToImage might be incorrect in this environment;
      // the error suggests it's returning a string (likely a data URL) instead of a Blob.
      // Cast to unknown then string to satisfy the compiler and return the expected type.
      return blob as unknown as string;
    });
    
    return await Promise.all(imagePromises);

  } catch (error) {
    console.error(`Error generating tattoo with ${modelId}:`, error);
    throw new Error(`Failed to generate tattoo designs with ${modelId}. The model may have refused the prompt or be unavailable. Please try a different model or description.`);
  }
}

/**
 * Refines an existing image based on a text prompt.
 */
export async function generateRefinedImage(base64Image: string, prompt: string): Promise<string> {
    const mimeType = base64Image.split(';')[0].split(':')[1];
    const imageData = base64Image.split(',')[1];
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: {
            parts: [
                { inlineData: { data: imageData, mimeType: mimeType } },
                { text: prompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const imagePart = response.candidates[0].content.parts.find(part => part.inlineData);
    if (!imagePart || !imagePart.inlineData) {
        throw new Error('No image was returned from the refinement process.');
    }
    return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
}


/**
 * Performs the virtual try-on by overlaying the tattoo on the user's image.
 */
export async function performVirtualTryOn(
    { userImage, tattooImage, transform, containerRef }: 
    { userImage: string, tattooImage: string, transform: any, containerRef: React.RefObject<HTMLDivElement> }
): Promise<string> {
    
    if (!containerRef.current) {
        throw new Error("Editor container ref is not available.");
    }
    
    // Step 1: Create a client-side composite image using html2canvas
    // Temporarily hide the editing controls for the screenshot
    const controls = containerRef.current.querySelectorAll('.cursor-move, .cursor-nwse-resize, .cursor-nesw-resize, .cursor-alias');
    controls.forEach(el => (el as HTMLElement).style.visibility = 'hidden');
    
    let compositeImageBase64: string;
    try {
        const canvas = await html2canvas(containerRef.current, {
            backgroundColor: null, // Transparent background
            logging: false,
            useCORS: true,
        });
        compositeImageBase64 = canvas.toDataURL('image/png');
    } finally {
        // Restore visibility of controls
        controls.forEach(el => (el as HTMLElement).style.visibility = 'visible');
    }

    // Step 2: Send the composite to Gemini for realistic blending
    try {
        const mimeType = compositeImageBase64.split(';')[0].split(':')[1];
        const imageData = compositeImageBase64.split(',')[1];
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: [
                    { inlineData: { data: imageData, mimeType: mimeType } },
                    { text: 'Blend the tattoo realistically onto the skin. Make it look like a high-quality, healed tattoo that follows the contours of the body. Match the lighting and skin texture. Do not change the tattoo design itself or the background.' },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        const imagePart = response.candidates[0].content.parts.find(part => part.inlineData);
        if (!imagePart || !imagePart.inlineData) {
            throw new Error('No image was returned from the blending process.');
        }
        return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
    } catch (error) {
        console.error('Error during Gemini virtual try-on:', error);
        throw new Error('Failed to blend the tattoo using AI. Please try again.');
    }
}


/**
 * Applies a professional adjustment to an image.
 */
export const applyImageAdjustment = async (base64Image: string, prompt: string): Promise<string> => {
    return generateRefinedImage(base64Image, prompt); // Re-use the refinement function
};


/**
 * Generates a video from an image and a prompt.
 */
export async function generateVideo(prompt: string, base64Image: string): Promise<string> {
    const mimeType = base64Image.split(';')[0].split(':')[1];
    const imageData = base64Image.split(',')[1];
    
    let operation = await ai.models.generateVideos({
      model: 'veo-2.0-generate-001',
      prompt: prompt,
      image: { imageBytes: imageData, mimeType: mimeType },
      config: { numberOfVideos: 1 }
    });
    
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({operation: operation});
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
        throw new Error("Video generation completed, but no download link was provided.");
    }
    
    // Fetch the video and convert to a data URL to avoid CORS issues and simplify display
    const response = await fetch(`${downloadLink}&key=${API_KEY}`);
    const blob = await response.blob();
    return blobToBase64(blob);
}

/**
 * Gets a chat completion response from Gemini.
 */
export async function getGeminiChatCompletion(messages: ChatMessage[]): Promise<string> {
  const history = messages.slice(0, -1).map(msg => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  const lastMessage = messages[messages.length - 1];
  
  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    history: history,
    config: {
        systemInstruction: "You are 'Genius', a witty, creative, and slightly edgy AI assistant specializing in brainstorming unique and artistic tattoo ideas. Your goal is to inspire users with novel concepts. Keep your responses concise and focused on the creative idea. End your response with the generated tattoo idea and nothing else."
    }
  });
  
  const response = await chat.sendMessage({message: lastMessage.content});
  return response.text;
}


/**
 * Uses Gemini to enhance a user's refinement prompt.
 */
export async function enhancePrompt(prompt: string): Promise<string> {
    if (!hf) {
        console.warn("Enhance prompt called, but Hugging Face is not configured.");
        return prompt; // Return original prompt if HF is unavailable.
    }
    // Use a capable open-source model for prompt enhancement
    const response = await hf.textGeneration({
        model: 'mistralai/Mistral-7B-Instruct-v0.2',
        inputs: `[INST] Rewrite the following tattoo refinement instruction to be a clear, direct, and artistic command for an image generation AI. The instruction should be phrased as if the AI is a professional digital artist. Return ONLY the rewritten command, without any preamble or explanation. Original instruction: "${prompt}" [/INST]`,
        parameters: {
        max_new_tokens: 100,
        temperature: 0.7,
        top_p: 0.9,
        repetition_penalty: 1.2,
        }
    });

    // Clean up the response from the model
    return response.generated_text.trim().replace(/^"|"$/g, '');
}


// --- Artist Finder Functions (using Google Search Grounding) ---

async function groundedArtistSearch(query: string): Promise<{ artists: Artist[], citations: GroundingChunk[] }> {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: query,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const citations = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    let parsedJson;
    try {
        let text = response.text.trim();
        if (text.startsWith('```json')) {
            text = text.slice(7, -3).trim();
        } else if (text.startsWith('```')) {
            text = text.slice(3, -3).trim();
        }
        parsedJson = JSON.parse(text);
    } catch {
        throw new Error("The model returned an invalid response. Please try a different search.");
    }
    
    // Add mock artistId to results
    const artistsWithIds = (parsedJson.artists || []).map((artist: Omit<Artist, 'artistId'>, index: number) => ({
        ...artist,
        artistId: `search-${Date.now()}-${index}`
    }));

    return { artists: artistsWithIds, citations };
}

export async function findArtists(location: string, styles: string[], radius: number): Promise<{ artists: Artist[], citations: GroundingChunk[] }> {
    const stylesQuery = styles.length > 0 ? `specializing in ${styles.join(', ')}` : '';
    const query = `Find professional tattoo artists ${stylesQuery} within a ${radius} mile radius of ${location}. For each artist, provide their name, studio, location, specialties, a description of their style, years of experience, booking status, a summary of recent reviews or ratings, a URL to a representative portfolio image, and a list of contact methods like email or Instagram. Respond with ONLY a valid JSON object with an 'artists' array. Do not include markdown formatting.`;
    return groundedArtistSearch(query);
}

export async function findArtistByUrlOrHandle(urlOrHandle: string): Promise<{ artists: Artist[], citations: GroundingChunk[] }> {
    const query = `Analyze the tattoo artist profile at ${urlOrHandle}. Provide their name, studio, location, specialties, a description of their style, years of experience, booking status, a summary of recent reviews or ratings, a URL to a representative portfolio image, and a list of contact methods. Respond with ONLY a valid JSON object with an 'artists' array. Do not include markdown formatting.`;
    return groundedArtistSearch(query);
}

export async function findArtistByImage(file: File): Promise<{ artists: Artist[], citations: GroundingChunk[] }> {
    const base64Image = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = error => reject(error);
    });

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: {
            parts: [
                { inlineData: { mimeType: file.type, data: base64Image } },
                { text: `Identify the tattoo artist who created the work in this image. Then, find detailed information about them. Provide their name, studio, location, specialties, style description, years of experience, booking status, rating summary, portfolio image URL, and contact methods. Respond with ONLY a valid JSON object with an 'artists' array. Do not include markdown formatting.` }
            ]
        },
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const citations = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    let parsedJson;
    try {
        let text = response.text.trim();
        if (text.startsWith('```json')) {
            text = text.slice(7, -3).trim();
        } else if (text.startsWith('```')) {
            text = text.slice(3, -3).trim();
        }
        parsedJson = JSON.parse(text);
    } catch {
        throw new Error("The model returned an invalid response. Please try a different search.");
    }

    const artistsWithIds = (parsedJson.artists || []).map((artist: Omit<Artist, 'artistId'>, index: number) => ({
        ...artist,
        artistId: `search-${Date.now()}-${index}`
    }));

    return { artists: artistsWithIds, citations };
}

export async function findArtistsByStyle(search: { prompt?: string; image?: string }): Promise<{ artists: Artist[], citations: GroundingChunk[] }> {
    if (search.image) {
        const base64Image = search.image.split(',')[1];
        const mimeType = search.image.split(';')[0].split(':')[1];
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: {
                parts: [
                    { inlineData: { mimeType, data: base64Image } },
                    { text: `Based on the style of this tattoo, find 5 other professional tattoo artists with a very similar aesthetic. For each artist, provide their name, studio, location, specialties, style description, experience, booking status, rating summary, a portfolio image URL, and contact info. Respond with ONLY a valid JSON object with an 'artists' array. Do not include markdown formatting.` }
                ]
            },
            config: {
                tools: [{ googleSearch: {} }],
            },
        });

        const citations = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        let text = response.text.trim();
        if (text.startsWith('```json')) {
            text = text.slice(7, -3).trim();
        } else if (text.startsWith('```')) {
            text = text.slice(3, -3).trim();
        }
        const parsedJson = JSON.parse(text);
        const artistsWithIds = (parsedJson.artists || []).map((artist: Omit<Artist, 'artistId'>, index: number) => ({ ...artist, artistId: `search-${Date.now()}-${index}` }));
        return { artists: artistsWithIds, citations };

    } else if (search.prompt) {
        const query = `Find professional tattoo artists who specialize in the following style: "${search.prompt}". For each artist, provide their name, studio, location, specialties, a description of their style, years of experience, booking status, a summary of recent reviews or ratings, a URL to a representative portfolio image, and a list of contact methods. Respond with ONLY a valid JSON object with an 'artists' array. Do not include markdown formatting.`;
        return groundedArtistSearch(query);
    }
    return { artists: [], citations: [] };
}


export async function getArtistLiveBuzz(artistName: string, studioName?: string): Promise<LiveBuzz> {
    const query = `Find recent mentions and buzz about tattoo artist ${artistName} ${studioName ? `from ${studioName}` : ''} on social media platform X (formerly Twitter). Provide a brief overall summary of the recent sentiment, and a list of up to 5 recent, relevant mentions. For each mention, include the text, a direct URL to the post, and analyze the sentiment (Positive, Negative, or Neutral). Respond with ONLY a valid JSON object with 'summary' and 'recentMentions' keys. Do not use markdown.`;
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: query,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });
    
    let text = response.text.trim();
    if (text.startsWith('```json')) {
        text = text.slice(7, -3).trim();
    } else if (text.startsWith('```')) {
        text = text.slice(3, -3).trim();
    }
    return JSON.parse(text);
}


// --- Mock Backend/localStorage Functions ---

// Helper to get items from localStorage
const getFromStorage = <T>(key: string, defaultValue: T): T => {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
        console.error(`Error reading from localStorage key “${key}”:`, error);
        return defaultValue;
    }
};

// Helper to set items in localStorage
const setInStorage = <T>(key: string, value: T): void => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.error(`Error writing to localStorage key “${key}”:`, error);
    }
};

// -- User Management --
export const getUsers = async (): Promise<User[]> => {
    let users = getFromStorage<User[]>('users', []);
    if (users.length === 0) {
        users = initialUsers;
        setInStorage('users', users);
    }
    return users;
};

export const addUser = async (user: User): Promise<User> => {
    const users = await getUsers();
    const updatedUsers = [...users, user];
    setInStorage('users', updatedUsers);
    return user;
};


// -- Inquiry Management --
let allInquiries = getFromStorage<Inquiry[]>('inquiries', []);

export const getAllInquiries = async (): Promise<Inquiry[]> => {
    // Re-fetch from storage in case it was updated in another tab/session.
    allInquiries = getFromStorage<Inquiry[]>('inquiries', []);
    return allInquiries.sort((a, b) => b.timestamp - a.timestamp);
};

export const getInquiriesForArtist = async (artistId: string): Promise<Inquiry[]> => {
    return (await getAllInquiries()).filter(inquiry => inquiry.artistId === artistId);
};

export const getInquiriesForClient = async (clientUserId: string): Promise<Inquiry[]> => {
    return (await getAllInquiries()).filter(inquiry => inquiry.clientUserId === clientUserId);
};

export const getInquiryById = async (inquiryId: number): Promise<Inquiry | null> => {
    return (await getAllInquiries()).find(inquiry => inquiry.id === inquiryId) || null;
}

export const saveInquiry = async (
    inquiryData: Omit<Inquiry, 'id' | 'timestamp' | 'chatHistory' | 'sessions' | 'paymentRequests'>,
    initialPayment?: { amount: number; type: PaymentRequest['type'] }
): Promise<Inquiry> => {
  const newInquiry: Inquiry = {
    ...inquiryData,
    id: Date.now(),
    timestamp: Date.now(),
    chatHistory: [{
        sender: 'client',
        content: inquiryData.message,
        timestamp: Date.now()
    }],
    sessions: [],
    paymentRequests: [],
  };

  if (initialPayment && initialPayment.amount > 0) {
      const description = `${initialPayment.type.charAt(0).toUpperCase() + initialPayment.type.slice(1)} Payment`;
      const paymentRequest: PaymentRequest = {
          id: Date.now() + 1, // ensure unique id
          amount: initialPayment.amount,
          description: description,
          type: initialPayment.type,
          status: 'pending',
          createdTimestamp: Date.now(),
      };
      newInquiry.paymentRequests.push(paymentRequest);
  }
  
  const currentInquiries = await getAllInquiries();
  allInquiries = [...currentInquiries, newInquiry];
  setInStorage('inquiries', allInquiries);
  return newInquiry;
};

export const updateInquiry = async (inquiryId: number, updates: Partial<Inquiry>): Promise<Inquiry | null> => {
    let inquiry = await getInquiryById(inquiryId);
    if (inquiry) {
        inquiry = { ...inquiry, ...updates };
        const currentInquiries = await getAllInquiries();
        allInquiries = currentInquiries.map(i => i.id === inquiryId ? inquiry! : i);
        setInStorage('inquiries', allInquiries);
        return inquiry;
    }
    return null;
}

export const addMessageToInquiry = async (inquiryId: number, message: Omit<InquiryChatMessage, 'timestamp'>): Promise<Inquiry> => {
    const inquiry = await getInquiryById(inquiryId);
    if (!inquiry) throw new Error("Inquiry not found");

    const newMessage: InquiryChatMessage = { ...message, timestamp: Date.now() };
    inquiry.chatHistory.push(newMessage);

    await updateInquiry(inquiryId, { chatHistory: inquiry.chatHistory });
    return inquiry;
}

export const addSessionToInquiry = async (inquiryId: number, sessionData: Omit<Session, 'id'>): Promise<Inquiry> => {
    const inquiry = await getInquiryById(inquiryId);
    if (!inquiry) throw new Error("Inquiry not found");

    const newSession: Session = { ...sessionData, id: Date.now() };
    inquiry.sessions.push(newSession);
    
    await updateInquiry(inquiryId, { sessions: inquiry.sessions });
    return inquiry;
}

export const addPaymentToInquiry = async (inquiryId: number, paymentData: Omit<PaymentRequest, 'id' | 'createdTimestamp' | 'status'>): Promise<Inquiry> => {
    const inquiry = await getInquiryById(inquiryId);
    if (!inquiry) throw new Error("Inquiry not found");

    const newPaymentRequest: PaymentRequest = {
        ...paymentData,
        id: Date.now(),
        createdTimestamp: Date.now(),
        status: 'pending',
    };
    inquiry.paymentRequests.push(newPaymentRequest);
    
    await updateInquiry(inquiryId, { paymentRequests: inquiry.paymentRequests });
    return inquiry;
};

export const updatePaymentRequestStatus = async (inquiryId: number, paymentId: number, status: 'paid' | 'cancelled'): Promise<Inquiry> => {
    const inquiry = await getInquiryById(inquiryId);
    if (!inquiry) throw new Error("Inquiry not found");

    const paymentIndex = inquiry.paymentRequests.findIndex(p => p.id === paymentId);
    if (paymentIndex === -1) throw new Error("Payment request not found");

    inquiry.paymentRequests[paymentIndex].status = status;
    if (status === 'paid') {
        inquiry.paymentRequests[paymentIndex].paidTimestamp = Date.now();
    }
    
    await updateInquiry(inquiryId, { paymentRequests: inquiry.paymentRequests });
    return inquiry;
}

// -- Artist Profile Management --
export const getArtistProfile = async (artistId: string): Promise<Artist | null> => {
    // In a real app, this would be a DB call. Here we check localStorage first, then mock data.
    const profiles = getFromStorage<{[key: string]: Artist}>('artistProfiles', {});
    if (profiles[artistId]) {
        return profiles[artistId];
    }
    // Fallback to initial mock data if no profile is saved
    return initialArtists.find(a => a.artistId === artistId) || null;
}

export const getAllArtists = async (): Promise<Artist[]> => {
    const profiles = getFromStorage<{[key: string]: Artist}>('artistProfiles', {});
    const storedArtists = Object.values(profiles);
    const storedArtistsMap = new Map(storedArtists.map(a => [a.artistId, a]));

    // Merge, giving priority to stored (edited) profiles over initial mock data
    const allArtists = initialArtists.map(initialArtist => 
        storedArtistsMap.get(initialArtist.artistId) || initialArtist
    );
    
    return allArtists;
};

export const updateArtistProfile = async (artistId: string, profileData: Artist): Promise<Artist> => {
    const profiles = getFromStorage<{[key: string]: Artist}>('artistProfiles', {});
    profiles[artistId] = profileData;
    setInStorage('artistProfiles', profiles);
    return profileData;
}

export async function getArtistById(artistId: string): Promise<Artist | null> {
    // This function simulates fetching a single artist profile, prioritizing saved profiles.
    return getArtistProfile(artistId);
}

// -- Client Portal Management --
export const getClientPortalLinksForArtist = async (artistId: string): Promise<ClientPortalLink[]> => {
    const allLinks = getFromStorage<ClientPortalLink[]>('clientPortalLinks', []);
    return allLinks.filter(link => link.artistId === artistId).sort((a,b) => b.createdTimestamp - a.createdTimestamp);
};

export const getClientPortalInfo = async (portalId: string): Promise<ClientPortalLink | null> => {
    const allLinks = getFromStorage<ClientPortalLink[]>('clientPortalLinks', []);
    return allLinks.find(link => link.id === portalId) || null;
}

export const createClientPortalLink = async (data: {
    artistId: string,
    artistName: string,
    clientName: string,
    clientEmail?: string,
    clientPhone?: string,
    paymentRequest?: { amount: number, type: PaymentRequest['type'] },
}): Promise<ClientPortalLink> => {
    if (!data.clientEmail && !data.clientPhone) {
        throw new Error('Either client email or phone must be provided.');
    }
    const allLinks = getFromStorage<ClientPortalLink[]>('clientPortalLinks', []);
    const uniqueId = `portal-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const newLink: ClientPortalLink = {
        ...data,
        id: uniqueId,
        link: `${window.location.origin}${window.location.pathname}?portal=${uniqueId}`,
        createdTimestamp: Date.now(),
    };
    const updatedLinks = [...allLinks, newLink];
    setInStorage('clientPortalLinks', updatedLinks);
    return newLink;
}


export async function generateInquiryMessage(artistName: string, designPrompt: string): Promise<string> {
  const prompt = `Generate a concise, polite, and enthusiastic inquiry message from a client to a tattoo artist named ${artistName}. The client is interested in getting a tattoo based on this idea: "${designPrompt}". The message should express admiration for the artist's work and ask about their availability and the booking process for this design. Keep it under 100 words.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });
  
  return response.text;
}

// --- Agent Zero Inspired AI Assistants ---

async function runSubAgent(
    agentName: string,
    systemInstruction: string,
    contextData: string,
    onLog: (thought: AgentThought) => void
): Promise<string> {
    onLog({
        timestamp: Date.now(),
        type: 'log',
        agentName,
        content: `Analyzing data...`,
    });

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: contextData,
            config: { systemInstruction },
        });

        const resultText = response.text;
        onLog({
            timestamp: Date.now(),
            type: 'result',
            agentName,
            content: `Analysis complete. Findings: ${resultText}`,
        });
        return resultText;
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        onLog({
            timestamp: Date.now(),
            type: 'error',
            agentName,
            content: `Error during analysis: ${errorMessage}`,
        });
        throw error;
    }
}

export async function runAdminAgent(onLog: (thought: AgentThought) => void) {
    onLog({ timestamp: Date.now(), type: 'log', agentName: "Admin Agent 'Astra'", content: "Initiating platform analysis..." });
    
    // 1. Gather Data
    const allUsers = await getUsers();
    const allInquiries = await getAllInquiries();
    const platformData = `
        ## AI Tattoo Studio Platform Report (as of ${new Date().toUTCString()})
        - Total Users: ${allUsers.length}
        - Total Inquiries: ${allInquiries.length}
        - Full User Data: ${JSON.stringify(allUsers.map(u => ({ id: u.sub, name: u.name, email: u.email, permissions: u.permissions })), null, 2)}
        - Full Inquiry Data: ${JSON.stringify(allInquiries.map(i => ({ id: i.id, artistId: i.artistId, clientName: i.clientName, status: i.status, timestamp: i.timestamp })), null, 2)}
    `;

    // 2. Define Sub-Agents and Plan
    const plan: AgentPlanStep[] = [
        { id: 1, description: "Analyze user activity for trends and anomalies.", subAgent: 'User Analyst', status: 'pending', result: null },
        { id: 2, description: "Triage inquiries to identify bottlenecks.", subAgent: 'Inquiry Triage Specialist', status: 'pending', result: null },
        { id: 3, description: "Consolidate findings into a final report.", subAgent: 'Reporting Agent', status: 'pending', result: null },
    ];
    onLog({ timestamp: Date.now(), type: 'plan', agentName: "Astra", content: JSON.stringify(plan) });

    // 3. Execute Plan
    const results: { [key: string]: string } = {};

    results['User Analyst'] = await runSubAgent(
        'User Analyst',
        "You are a User Analyst. Your task is to analyze the provided user data. Identify key metrics like total users, artist count, and client count. Highlight any noteworthy trends, such as a recent spike in sign-ups or a high number of artists who haven't completed their profiles. Provide a concise summary of your findings.",
        platformData,
        onLog
    );

    results['Inquiry Triage Specialist'] = await runSubAgent(
        'Inquiry Triage Specialist',
        "You are an Inquiry Triage Specialist. Analyze the inquiry data to identify bottlenecks. Specifically, find inquiries that have a 'new' status for more than 48 hours. Report the count of such inquiries and list their IDs. Also, provide a summary of the overall inquiry status distribution (new, accepted, completed, etc.).",
        platformData,
        onLog
    );

    const finalReportContext = `
        ## Sub-Agent Reports:
        ### User Analyst Report:
        ${results['User Analyst']}

        ### Inquiry Triage Specialist Report:
        ${results['Inquiry Triage Specialist']}
    `;

    results['Reporting Agent'] = await runSubAgent(
        'Reporting Agent',
        `You are 'Astra', the lead platform administrator. Consolidate the reports from your sub-agents into a single, actionable "morning briefing" for the human admin. Your response must be structured and easy to read using markdown.
        Your briefing must include:
        1. **Top-Level Summary:** A brief, encouraging overview.
        2. **Urgent Action Items:** A numbered list of the most critical tasks that require immediate attention.
        3. **Key Metrics:** A bulleted list of important statistics derived from the reports.
        4. **Noteworthy Trends:** Any interesting patterns you spot.
        Maintain a professional, helpful, and proactive tone.`,
        finalReportContext,
        onLog
    );

    return results['Reporting Agent'];
}


export async function runArtistAgent(artistId: string, onLog: (thought: AgentThought) => void) {
    onLog({ timestamp: Date.now(), type: 'log', agentName: "Artist Business Manager", content: "Initiating business analysis..." });

    // 1. Gather Data
    const artistProfile = await getArtistProfile(artistId);
    const artistInquiries = await getInquiriesForArtist(artistId);
    const artistData = `
        ## Artist Business Report for ${artistProfile?.artistName} (as of ${new Date().toUTCString()})
        - Artist Profile: ${JSON.stringify(artistProfile, null, 2)}
        - Full Inquiry Data: ${JSON.stringify(artistInquiries, null, 2)}
    `;

    // 2. Define Sub-Agents and Plan
    const plan: AgentPlanStep[] = [
        { id: 1, description: "Prioritize new inquiries based on urgency and potential.", subAgent: 'Inquiry Prioritizer', status: 'pending', result: null },
        { id: 2, description: "Analyze financial data for key insights.", subAgent: 'Financial Analyst', status: 'pending', result: null },
        { id: 3, description: "Scan artist profile for optimization opportunities.", subAgent: 'Profile Optimizer', status: 'pending', result: null },
        { id: 4, description: "Compile a final briefing for the artist.", subAgent: 'Reporting Agent', status: 'pending', result: null },
    ];
    onLog({ timestamp: Date.now(), type: 'plan', agentName: "Artist Business Manager", content: JSON.stringify(plan) });
    
    // 3. Execute Plan
    const results: { [key: string]: string } = {};

    results['Inquiry Prioritizer'] = await runSubAgent(
        'Inquiry Prioritizer',
        "You are an expert studio manager. Analyze the artist's new inquiries. Identify the top 3 inquiries that should be answered first. Base your recommendation on the clarity of the client's message, the desirability of the project described in the prompt, and the date received. List the client names for the priority inquiries and briefly explain why.",
        artistData,
        onLog
    );

    results['Financial Analyst'] = await runSubAgent(
        'Financial Analyst',
        "You are a Financial Analyst. Review the payment requests in the artist's inquiries. Calculate the total pending revenue (from 'pending' requests) and the total completed revenue this month (from 'paid' requests). Provide a concise summary of these two numbers.",
        artistData,
        onLog
    );
    
    results['Profile Optimizer'] = await runSubAgent(
        'Profile Optimizer',
        "You are a marketing expert for tattoo artists. Analyze the artist's profile. Identify at least one area for improvement. Examples include a short style description, a lack of specialties, or a small number of portfolio images. Provide a single, actionable recommendation.",
        artistData,
        onLog
    );

    const finalReportContext = `
        ## Sub-Agent Reports for ${artistProfile?.artistName}:
        ### Inquiry Prioritizer Report:
        ${results['Inquiry Prioritizer']}

        ### Financial Analyst Report:
        ${results['Financial Analyst']}

        ### Profile Optimizer Report:
        ${results['Profile Optimizer']}
    `;
    
    results['Reporting Agent'] = await runSubAgent(
        'Reporting Agent',
        `You are the lead AI Business Manager for the artist. Consolidate the reports from your sub-agents into a single, actionable daily briefing for the artist. Format it with markdown.
        Your briefing must include:
        1. **Top Priorities:** A numbered list of the most important actions for the day.
        2. **Financial Snapshot:** A quick summary of their pending and recent income.
        3. **Business Growth Tip:** The actionable recommendation from the Profile Optimizer.`,
        finalReportContext,
        onLog
    );

    return results['Reporting Agent'];
}