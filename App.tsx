/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import StartScreen from './components/StartScreen';
import ControlPanel from './components/ControlPanel';
import MyDesignsGallery from './components/MyDesignsGallery';
import ArtistFinder from './components/ArtistFinder';
import ArtistSourcesModal from './components/ArtistSourcesModal';
import BookingInquiryModal from './components/BookingInquiryModal';
import ArtistDashboard from './components/ArtistDashboard';
import AdminDashboard from './components/AdminDashboard';
import InteractiveBackground from './components/InteractiveBackground';
import LoginScreen from './components/LoginScreen';
// FIX: Import the shared `View` type to resolve a type conflict with Header.tsx.
import { SavedDesign, Inspiration, TattooTransform, ChatMessage, Artist, GroundingChunk, GenerationModelId, User, View, ClientPortalLink } from './types';
import {
  generateRefinedImage,
  generateTattoo,
  getGeminiChatCompletion,
  findArtists,
  findArtistByUrlOrHandle,
  findArtistByImage,
  findArtistsByStyle,
  performVirtualTryOn,
  applyImageAdjustment,
  generateVideo,
  enhancePrompt,
  getUsers,
  addUser,
  getClientPortalInfo,
  getArtistById,
} from './services/geminiService';

const App: React.FC = () => {
    // App State
    const [currentView, setCurrentView] = useState<View>('designer');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [clientPortalInfo, setClientPortalInfo] = useState<ClientPortalLink | null>(null);
    
    // Design State
    const [tattooPrompt, setTattooPrompt] = useState('');
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [isChatLoading, setIsChatLoading] = useState(false);
    const [generatedTattoos, setGeneratedTattoos] = useState<string[]>([]);
    const [selectedTattoo, setSelectedTattoo] = useState<string | null>(null);
    const [refinementPrompt, setRefinementPrompt] = useState('');
    const [isEnhancingPrompt, setIsEnhancingPrompt] = useState(false);
    
    // Try-On State
    const tryOnUploaderRef = useRef<HTMLInputElement>(null);
    const editorContainerRef = useRef<HTMLDivElement>(null);
    const [tryOnImage, setTryOnImage] = useState<File | null>(null);
    const [tryOnImageURL, setTryOnImageURL] = useState<string | null>(null);
    const [tryOnImageDimensions, setTryOnImageDimensions] = useState<{width: number, height: number} | null>(null);
    const [tattooTransform, setTattooTransform] = useState<TattooTransform>({ x: 150, y: 150, scale: 0.5, rotation: 0, opacity: 1 });
    const [finalImage, setFinalImage] = useState<string | null>(null);
    const [previousFinalImage, setPreviousFinalImage] = useState<string | null>(null);
    
    // Video State
    const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
    
    // Gallery State
    const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
    const [inspirations, setInspirations] = useState<Inspiration[]>([]);
    const [saveButtonText, setSaveButtonText] = useState('Save to My Designs');
    
    // Artist Finder State
    const [foundArtists, setFoundArtists] = useState<Artist[]>([]);
    const [citations, setCitations] = useState<GroundingChunk[]>([]);
    const [isFindingArtists, setIsFindingArtists] = useState(false);
    const [specificArtistLoadingMessage, setSpecificArtistLoadingMessage] = useState('');
    const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
    const [isArtistModalOpen, setIsArtistModalOpen] = useState(false);
    const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
    
    // Artist finder filters and sorting state
    const [artistSortOrder, setArtistSortOrder] = useState<'default' | 'experience' | 'rating'>('default');
    const [artistBookingStatusFilter, setArtistBookingStatusFilter] = useState<'all' | 'open' | 'closed'>('all');
    const [artistFilterStyles, setArtistFilterStyles] = useState<string[]>([]);
    
    // Image Preview Modal
    const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
    
    // Artist Dashboard
    const [initialInquiryId, setInitialInquiryId] = useState<number | null>(null);
    
    // Model Selection
    const [selectedGenModel, setSelectedGenModel] = useState<GenerationModelId>('imagen-4.0-generate-001');

    // Load data from localStorage on initial render
    useEffect(() => {
        const loadInitialData = async () => {
            try {
                // Check for client portal link
                const urlParams = new URLSearchParams(window.location.search);
                const portalId = urlParams.get('portal');
                if (portalId) {
                    const portalInfo = await getClientPortalInfo(portalId);
                    if (portalInfo) {
                        setClientPortalInfo(portalInfo);
                        // Simulate a generic client login for the portal
                        const clientIdentifier = portalInfo.clientEmail || portalInfo.clientPhone || portalId;
                        setUser({
                            sub: `client-${portalId}`,
                            name: portalInfo.clientName,
                            email: portalInfo.clientEmail || `${clientIdentifier.replace(/\D/g, '')}@portal.local`,
                            picture: `https://i.pravatar.cc/150?u=${clientIdentifier}`,
                            passwordHash: '',
                            permissions: { canCreateDesigns: true, canAccessArtistDashboard: false, canViewAnalytics: false, canManageUsers: false, canManageArtists: false }
                        });
                        setCurrentView('designer');
                    }
                }

                const saved = localStorage.getItem('savedDesigns');
                if (saved) setSavedDesigns(JSON.parse(saved));

                const savedInspirations = localStorage.getItem('inspirations');
                if (savedInspirations) setInspirations(JSON.parse(savedInspirations));
                
                const usersFromDb = await getUsers();
                setAllUsers(usersFromDb);

            } catch (e) {
                console.error("Failed to load data from localStorage or portal", e);
            }
        };
        loadInitialData();
    }, []);

    // Persist data to localStorage when it changes
    useEffect(() => {
        try {
            localStorage.setItem('savedDesigns', JSON.stringify(savedDesigns));
        } catch (e) {
            console.error("Failed to save designs to localStorage", e);
        }
    }, [savedDesigns]);

    useEffect(() => {
        try {
            localStorage.setItem('inspirations', JSON.stringify(inspirations));
        } catch (e) {
            console.error("Failed to save inspirations to localStorage", e);
        }
    }, [inspirations]);
    
    const handleError = (err: any, context = 'An unexpected error occurred') => {
        console.error(context, err);
        const message = err instanceof Error ? err.message : String(err);
        setError(`${context}: ${message}`);
        setIsLoading(false);
        setIsChatLoading(false);
        setIsFindingArtists(false);
    };

    const clearError = () => setError(null);

    const handleStart = () => setCurrentView('designer');
    
    const handleReset = () => {
        setTattooPrompt('');
        setChatMessages([]);
        setGeneratedTattoos([]);
        setSelectedTattoo(null);
        setTryOnImage(null);
        setTryOnImageURL(null);
        setFinalImage(null);
        setPreviousFinalImage(null);
        setGeneratedVideoUrl(null);
        setError(null);
        setIsLoading(false);
        setCurrentView('designer');
    };
    
    const handleSendChatMessage = async (message: string) => {
        const newMessages: ChatMessage[] = [...chatMessages, { role: 'user', content: message }];
        setChatMessages(newMessages);
        setIsChatLoading(true);
        try {
            const response = await getGeminiChatCompletion(newMessages);
            setChatMessages(prev => [...prev, { role: 'assistant', content: response }]);
            setTattooPrompt(response); // Set the latest AI suggestion as the main prompt
        } catch (err) {
            handleError(err, 'Failed to get chat response');
        } finally {
            setIsChatLoading(false);
        }
    };
    
    const handleGenerateTattoo = async (prompt: string, model: GenerationModelId) => {
        setTattooPrompt(prompt);
        setIsLoading(true);
        setGeneratedTattoos([]);
        setError(null);
        try {
            const images = await generateTattoo(prompt, model);
            setGeneratedTattoos(images);
        } catch (err) {
            handleError(err, 'Failed to generate tattoo designs');
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateRefinement = async () => {
        if (!selectedTattoo || !refinementPrompt) return;
        setIsLoading(true);
        setError(null);
        try {
            const newImage = await generateRefinedImage(selectedTattoo, refinementPrompt);
            setGeneratedTattoos(prev => [newImage, ...prev]);
            setSelectedTattoo(newImage); // Select the newly refined image
            setRefinementPrompt('');
        } catch (err) {
            handleError(err, 'Failed to refine image');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleEnhanceRefinementPrompt = async () => {
        if (!refinementPrompt) return;
        setIsEnhancingPrompt(true);
        try {
            const enhanced = await enhancePrompt(refinementPrompt);
            setRefinementPrompt(enhanced);
        } catch (err) {
            handleError(err, 'Failed to enhance prompt');
        } finally {
            setIsEnhancingPrompt(false);
        }
    };
    
    const handleSelectTryOnImage = (files: FileList | null) => {
        if (files && files[0]) {
            const file = files[0];
            setTryOnImage(file);
            const reader = new FileReader();
            reader.onload = (e) => {
                const url = e.target?.result as string;
                setTryOnImageURL(url);
                const img = new Image();
                img.onload = () => {
                    setTryOnImageDimensions({ width: img.width, height: img.height });
                };
                img.src = url;
            };
            reader.readAsDataURL(file);
        }
    };

    const handleVirtualTryOn = async () => {
        if (!tryOnImageURL || !selectedTattoo || !editorContainerRef.current) return;
        setIsLoading(true);
        setError(null);
        setFinalImage(null);
        try {
            const finalImageResult = await performVirtualTryOn({
                userImage: tryOnImageURL,
                tattooImage: selectedTattoo,
                transform: tattooTransform,
                containerRef: editorContainerRef,
            });
            setFinalImage(finalImageResult);
            setPreviousFinalImage(null);
        } catch (err) {
            handleError(err, 'Failed during virtual try-on');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleApplyAdjustment = async (prompt: string) => {
        if (!finalImage) return;
        setIsLoading(true);
        setError(null);
        try {
            const adjustedImage = await applyImageAdjustment(finalImage, prompt);
            setPreviousFinalImage(finalImage);
            setFinalImage(adjustedImage);
        } catch (err) {
            handleError(err, 'Failed to apply adjustment');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleUndoAdjustment = () => {
        if (previousFinalImage) {
            setFinalImage(previousFinalImage);
            setPreviousFinalImage(null);
        }
    };
    
    const handleOnGenerateVideo = async (prompt: string) => {
        if(!selectedTattoo) return;
        setIsLoading(true);
        setError(null);
        try {
            const videoUrl = await generateVideo(prompt, selectedTattoo);
            setGeneratedVideoUrl(videoUrl);
        } catch (err) {
            handleError(err, 'Failed to generate video');
        } finally {
            setIsLoading(false);
        }
    }

    const handleSaveDesign = () => {
        if (!finalImage || !selectedTattoo || !tattooPrompt) return;
        const newDesign: SavedDesign = {
            id: Date.now(),
            prompt: tattooPrompt,
            finalImageDataUrl: finalImage,
            selectedTattooDataUrl: selectedTattoo,
            tryOnImageDataUrl: tryOnImageURL!,
            transform: tattooTransform,
        };
        setSavedDesigns(prev => [newDesign, ...prev]);
        setSaveButtonText('Saved!');
        setTimeout(() => setSaveButtonText('Save to My Designs'), 2000);
    };
    
    const handleDeleteDesign = (id: number) => {
        setSavedDesigns(prev => prev.filter(d => d.id !== id));
    };

    const handleLoadDesign = (design: SavedDesign) => {
        setTattooPrompt(design.prompt);
        setSelectedTattoo(design.selectedTattooDataUrl);
        setTryOnImageURL(design.tryOnImageDataUrl);
        setFinalImage(design.finalImageDataUrl);
        setTattooTransform(design.transform);
        setGeneratedTattoos([design.selectedTattooDataUrl]);
        setCurrentView('designer');
    };
    
    const handleSaveInspiration = (imageDataUrl: string) => {
        setInspirations(prev => {
            const exists = prev.some(i => i.imageDataUrl === imageDataUrl);
            if (exists) {
                return prev.filter(i => i.imageDataUrl !== imageDataUrl);
            } else {
                const newInspiration: Inspiration = {
                    id: Date.now(),
                    imageDataUrl,
                    prompt: tattooPrompt,
                };
                return [newInspiration, ...prev];
            }
        });
    };
    
    const handleDeleteInspiration = (id: number) => {
        setInspirations(prev => prev.filter(i => i.id !== id));
    };

    const handleLoadInspiration = (inspiration: Inspiration) => {
        setTattooPrompt(inspiration.prompt);
        handleGenerateTattoo(inspiration.prompt, selectedGenModel);
        setCurrentView('designer');
    };

    // Artist Finder Logic
    const handleFindArtists = async (location: string, styles: string[] = [], radius: number = 50) => {
        setIsFindingArtists(true);
        setSpecificArtistLoadingMessage('');
        setError(null);
        try {
            const { artists, citations: newCitations } = await findArtists(location, styles, radius);
            setFoundArtists(artists);
            setCitations(newCitations);
        } catch (err) {
            handleError(err, 'Failed to find artists');
        } finally {
            setIsFindingArtists(false);
        }
    };
    
    const handleFindArtistByUrlOrHandle = async (query: string) => {
        setIsFindingArtists(true);
        setSpecificArtistLoadingMessage(`Analyzing profile for ${query}...`);
        setError(null);
        try {
            const { artists, citations: newCitations } = await findArtistByUrlOrHandle(query);
            setFoundArtists(artists);
            setCitations(newCitations);
        } catch (err) {
            handleError(err, 'Failed to find artist by profile');
        } finally {
            setIsFindingArtists(false);
            setSpecificArtistLoadingMessage('');
        }
    };
    
    const handleFindArtistByImage = async (file: File) => {
        setIsFindingArtists(true);
        setSpecificArtistLoadingMessage('Analyzing artist from image...');
        setError(null);
        try {
            const { artists, citations: newCitations } = await findArtistByImage(file);
            setFoundArtists(artists);
            setCitations(newCitations);
        } catch (err) {
            handleError(err, 'Failed to find artist by image');
        } finally {
            setIsFindingArtists(false);
            setSpecificArtistLoadingMessage('');
        }
    };

    const handleFindArtistsByStyle = async (search: { prompt?: string; image?: string }) => {
        setIsFindingArtists(true);
        setSpecificArtistLoadingMessage('Finding artists with a similar style...');
        setError(null);
        try {
            const { artists, citations: newCitations } = await findArtistsByStyle(search);
            setFoundArtists(artists);
            setCitations(newCitations);
        } catch (err) {
            handleError(err, 'Failed to find artists by style');
        } finally {
            setIsFindingArtists(false);
            setSpecificArtistLoadingMessage('');
        }
    };

    const handleSelectArtist = (artist: Artist) => {
        setSelectedArtist(artist);
        setIsArtistModalOpen(true);
    };
    
    const handleStartInquiry = (artist: Artist) => {
        setSelectedArtist(artist);
        setIsArtistModalOpen(false);
        setIsBookingModalOpen(true);
    };

    const handleSendToArtist = async () => {
        if (!clientPortalInfo) return;
        const artist = await getArtistById(clientPortalInfo.artistId);
        if (artist) {
            handleStartInquiry(artist);
        } else {
            handleError(new Error(`Could not find artist profile for ID: ${clientPortalInfo.artistId}`), 'Error preparing inquiry');
        }
    };

    const handleInquirySent = (inquiryId: number) => {
        setIsBookingModalOpen(false);
        // For client portal users, redirect them to the gallery (client portal) to see their new project
        if (clientPortalInfo) {
            // A bit of a hack to reset the URL and log them in properly to see their portal.
            // In a real app with routing, this would be a redirect.
            window.location.search = '';
        } else {
             // For regular users, send them to their artist's dashboard if they are an artist
            setInitialInquiryId(inquiryId);
            setCurrentView('dashboard');
        }
    };

    const handleOpenImagePreview = (url: string) => {
        setPreviewImageUrl(url);
        setIsImagePreviewOpen(true);
    };
    
    const handleLogin = (email: string, pass: string) => {
        clearError();
        const foundUser = allUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
        
        if (!foundUser) {
            setError("User not found.");
            return;
        }
        
        // This is a mock authentication check
        if (foundUser.passwordHash !== pass) {
            setError("Invalid password.");
            return;
        }

        setUser(foundUser);

        if (foundUser.permissions.canViewAnalytics) {
            setCurrentView('admin');
        } else if (foundUser.permissions.canAccessArtistDashboard) {
            setCurrentView('dashboard');
        } else {
            setCurrentView('start');
        }
    };

    const handleSignUp = async (newUserData: Omit<User, 'sub' | 'picture' | 'permissions'>, isArtist: boolean) => {
        clearError();
        const emailExists = allUsers.some(u => u.email.toLowerCase() === newUserData.email.toLowerCase());
        if (emailExists) {
            setError("An account with this email already exists.");
            return;
        }
        
        const newUser: User = {
            ...newUserData,
            sub: `user-${Date.now()}`,
            picture: `https://i.pravatar.cc/150?u=${newUserData.email}`,
            permissions: {
                canCreateDesigns: true,
                canAccessArtistDashboard: isArtist,
                canViewAnalytics: false,
                canManageUsers: false,
                canManageArtists: false,
            }
        };

        const addedUser = await addUser(newUser);
        setAllUsers(prev => [...prev, addedUser]);
        setUser(addedUser);
        
        if (addedUser.permissions.canAccessArtistDashboard) {
            setCurrentView('dashboard');
        } else {
            setCurrentView('start');
        }
    };

    const handleLogout = () => {
        setUser(null);
        // Reset to a default non-logged-in state
        setCurrentView('designer');
    };

    const handleDevNavigate = (view: View, userType: 'admin' | 'artist' | 'client') => {
        clearError();
        let userToLogin: User | undefined;
        
        if (userType === 'admin') {
            userToLogin = allUsers.find(u => u.email.toLowerCase() === 'admin@inkgenius.ai');
        } else if (userType === 'artist') {
            userToLogin = allUsers.find(u => u.email.toLowerCase() === 'artist@inkgenius.ai');
        } else { // client
            userToLogin = allUsers.find(u => u.email.toLowerCase() === 'client@inkgenius.ai');
        }

        if (userToLogin) {
            setUser(userToLogin);
            setCurrentView(view);
        } else {
            setError(`Could not find the demo user for role: ${userType}. Make sure initialUsers are loaded.`);
        }
    };

    const renderView = () => {
        // If in client portal mode, force designer view
        if (clientPortalInfo) {
            return <ControlPanel
                        clientPortalInfo={clientPortalInfo}
                        onSendToArtist={handleSendToArtist}
                        tattooPrompt={tattooPrompt}
                        isLoading={isLoading}
                        chatMessages={chatMessages}
                        onSendChatMessage={handleSendChatMessage}
                        isChatLoading={isChatLoading}
                        selectedGenModel={selectedGenModel}
                        setSelectedGenModel={setSelectedGenModel}
                        handleGenerateTattoo={handleGenerateTattoo}
                        isGenerating={isLoading && generatedTattoos.length === 0}
                        generatedTattoos={generatedTattoos}
                        onSelectTattoo={setSelectedTattoo}
                        selectedTattoo={selectedTattoo}
                        onDeselectTattoo={() => setSelectedTattoo(null)}
                        onSaveInspiration={handleSaveInspiration}
                        inspirations={inspirations}
                        refinementPrompt={refinementPrompt}
                        setRefinementPrompt={setRefinementPrompt}
                        handleGenerateRefinement={handleGenerateRefinement}
                        handleEnhanceRefinementPrompt={handleEnhanceRefinementPrompt}
                        isEnhancingPrompt={isEnhancingPrompt}
                        editorContainerRef={editorContainerRef}
                        tryOnImageURL={tryOnImageURL}
                        tryOnImageDimensions={tryOnImageDimensions}
                        tryOnUploaderRef={tryOnUploaderRef}
                        handleSelectTryOnImage={handleSelectTryOnImage}
                        tryOnImage={tryOnImage}
                        handleRemoveBackground={() => { /* Not implemented */ }}
                        tattooTransform={tattooTransform}
                        setTattooTransform={setTattooTransform}
                        handleVirtualTryOn={handleVirtualTryOn}
                        finalImage={finalImage}
                        handleApplyAdjustment={handleApplyAdjustment}
                        onSaveDesign={handleSaveDesign}
                        saveButtonText={saveButtonText}
                        previousFinalImage={previousFinalImage}
                        onUndoAdjustment={handleUndoAdjustment}
                        generatedVideoUrl={generatedVideoUrl}
                        onGenerateVideo={handleOnGenerateVideo}
                        onClearVideo={() => setGeneratedVideoUrl(null)}
                        onFindArtists={() => {}} // Disabled in portal mode
                        handleReset={handleReset}
                        error={error}
                        clearError={clearError}
                    />;
        }

        switch (currentView) {
            case 'start':
                return <StartScreen onStart={handleStart} />;
            case 'designer':
                return <ControlPanel
                            clientPortalInfo={null}
                            onSendToArtist={() => {}}
                            tattooPrompt={tattooPrompt}
                            isLoading={isLoading}
                            chatMessages={chatMessages}
                            onSendChatMessage={handleSendChatMessage}
                            isChatLoading={isChatLoading}
                            selectedGenModel={selectedGenModel}
                            setSelectedGenModel={setSelectedGenModel}
                            handleGenerateTattoo={handleGenerateTattoo}
                            isGenerating={isLoading && generatedTattoos.length === 0}
                            generatedTattoos={generatedTattoos}
                            onSelectTattoo={setSelectedTattoo}
                            selectedTattoo={selectedTattoo}
                            onDeselectTattoo={() => setSelectedTattoo(null)}
                            onSaveInspiration={handleSaveInspiration}
                            inspirations={inspirations}
                            refinementPrompt={refinementPrompt}
                            setRefinementPrompt={setRefinementPrompt}
                            handleGenerateRefinement={handleGenerateRefinement}
                            handleEnhanceRefinementPrompt={handleEnhanceRefinementPrompt}
                            isEnhancingPrompt={isEnhancingPrompt}
                            editorContainerRef={editorContainerRef}
                            tryOnImageURL={tryOnImageURL}
                            tryOnImageDimensions={tryOnImageDimensions}
                            tryOnUploaderRef={tryOnUploaderRef}
                            handleSelectTryOnImage={handleSelectTryOnImage}
                            tryOnImage={tryOnImage}
                            handleRemoveBackground={() => { /* Not implemented */ }}
                            tattooTransform={tattooTransform}
                            setTattooTransform={setTattooTransform}
                            handleVirtualTryOn={handleVirtualTryOn}
                            finalImage={finalImage}
                            handleApplyAdjustment={handleApplyAdjustment}
                            onSaveDesign={handleSaveDesign}
                            saveButtonText={saveButtonText}
                            previousFinalImage={previousFinalImage}
                            onUndoAdjustment={handleUndoAdjustment}
                            generatedVideoUrl={generatedVideoUrl}
                            onGenerateVideo={handleOnGenerateVideo}
                            onClearVideo={() => setGeneratedVideoUrl(null)}
                            onFindArtists={() => setCurrentView('finder')}
                            handleReset={handleReset}
                            error={error}
                            clearError={clearError}
                        />;
            case 'gallery':
                return <MyDesignsGallery
                            user={user}
                            onClose={() => setCurrentView('designer')}
                        />;
            case 'finder':
                return <ArtistFinder 
                            onClose={() => setCurrentView('designer')}
                            onFindArtists={handleFindArtists}
                            onFindArtistByUrlOrHandle={handleFindArtistByUrlOrHandle}
                            onFindArtistByImage={handleFindArtistByImage}
                            onFindArtistsByStyle={handleFindArtistsByStyle}
                            foundArtists={foundArtists}
                            citations={citations}
                            isFinding={isFindingArtists}
                            specificArtistLoadingMessage={specificArtistLoadingMessage}
                            error={error}
                            clearError={clearError}
                            onSelectArtist={handleSelectArtist}
                            onFindMoreArtists={() => alert('Find More Artists not implemented yet.')}
                            isFindingMore={false}
                            initialLocation="New York City"
                            initialStyles={[]}
                            initialRadius={50}
                            isImagePreviewOpen={isImagePreviewOpen}
                            onOpenImagePreview={handleOpenImagePreview}
                            onCloseImagePreview={() => setIsImagePreviewOpen(false)}
                            previewImageUrl={previewImageUrl}
                            artistSortOrder={artistSortOrder}
                            setArtistSortOrder={setArtistSortOrder}
                            artistBookingStatusFilter={artistBookingStatusFilter}
                            setArtistBookingStatusFilter={setArtistBookingStatusFilter}
                            artistFilterStyles={artistFilterStyles}
                            setArtistFilterStyles={setArtistFilterStyles}
                            savedDesigns={savedDesigns}
                            inspirations={inspirations}
                       />;
            case 'dashboard':
                return user && user.permissions.canAccessArtistDashboard ? <ArtistDashboard user={user} initialInquiryId={initialInquiryId} onClearInitialInquiry={() => setInitialInquiryId(null)} /> : <div>Access Denied</div>;
            case 'admin':
                return user?.permissions.canViewAnalytics ? <AdminDashboard /> : <div>Access Denied</div>;
            default:
                return <StartScreen onStart={handleStart} />;
        }
    };
    
    if (!user && !clientPortalInfo) {
        return (
            <div className="bg-gray-900 text-white min-h-screen font-sans flex flex-col items-center justify-center relative overflow-hidden">
                <InteractiveBackground />
                <LoginScreen onLogin={handleLogin} onSignUp={handleSignUp} error={error} onDevNavigate={handleDevNavigate} />
            </div>
        );
    }

    return (
        <div className="bg-gray-900 text-white min-h-screen font-sans flex flex-col items-center justify-start relative overflow-hidden">
            <InteractiveBackground />
            <div className="w-full h-full flex flex-col items-center justify-start z-10 relative">
                <Header 
                    currentView={currentView}
                    onNavigate={(view) => setCurrentView(view)}
                    user={user}
                    onLogout={handleLogout}
                    clientPortalInfo={clientPortalInfo}
                />
                {renderView()}
            </div>
            
            <ArtistSourcesModal 
                isOpen={isArtistModalOpen}
                onClose={() => setIsArtistModalOpen(false)}
                artist={selectedArtist}
                onStartInquiry={handleStartInquiry}
                showInquiryButton={!!user && !!finalImage}
            />

            <BookingInquiryModal
                isOpen={isBookingModalOpen}
                onClose={() => setIsBookingModalOpen(false)}
                data={selectedArtist && finalImage && selectedTattoo ? {
                    artist: selectedArtist,
                    finalImage,
                    selectedTattoo,
                    tattooPrompt,
                    user,
                    clientPortalInfo
                } : null}
                onInquirySent={handleInquirySent}
            />
        </div>
    );
};

export default App;