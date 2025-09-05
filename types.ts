/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

// FIX: Add a shared `View` type to be used across components to resolve a type conflict.
export type View = 'login' | 'start' | 'designer' | 'gallery' | 'finder' | 'dashboard' | 'admin';

export type GenerationModelId = string;

export interface SavedDesign {
    id: number;
    prompt: string;
    finalImageDataUrl: string;
    selectedTattooDataUrl: string;
    tryOnImageDataUrl: string;
    transform: TattooTransform;
}

export interface Inspiration {
    id: number;
    imageDataUrl: string;
    prompt: string;
}

export interface TattooTransform {
    x: number;
    y: number;
    scale: number;
    rotation: number;
    opacity: number;
}

export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

export interface Artist {
    artistId: string;
    artistName: string;
    profilePictureUrl?: string;
    studioName?: string;
    location?: string;
    specialties?: string[];
    styleDescription?: string;
    yearsExperience?: number;
    bookingStatus?: string;
    ratingSummary?: string;
    portfolioImageUrls?: string[];
    contactInfo?: { type: string, value: string }[];
    sources?: { type: string, url: string }[];
    phoneNumber?: string;
    depositAmount?: number;
}

export interface GroundingChunk {
    web?: {
        // FIX: Made uri and title optional to match the type from the @google/genai library.
        uri?: string;
        title?: string;
    };
}

export interface LiveBuzz {
    summary: string;
    recentMentions: {
        text: string;
        url: string;
        sentiment: 'Positive' | 'Negative' | 'Neutral';
    }[];
}

// Artist Dashboard & Inquiry Types
export type InquiryStatus = 'new' | 'accepted' | 'declined' | 'info_requested' | 'completed';

export interface InquiryChatMessage {
    sender: 'client' | 'artist';
    content: string;
    timestamp: number;
}

export interface Session {
    id: number;
    proposedDate: number; // timestamp
    durationMinutes: number;
    cost: number;
    status: 'proposed' | 'confirmed' | 'cancelled';
}

export interface PaymentRequest {
    id: number;
    amount: number;
    description: string;
    type: 'deposit' | 'partial' | 'session' | 'full';
    status: 'pending' | 'paid' | 'cancelled';
    createdTimestamp: number;
    paidTimestamp?: number;
    dueDate?: number;
}

export interface Inquiry {
    id: number;
    artistId: string;
    clientUserId: string;
    clientName: string;
    clientEmail: string;
    designPrompt: string;
    finalImageDataUrl: string;
    selectedTattooDataUrl: string;
    message: string;
    status: InquiryStatus;
    timestamp: number;
    chatHistory: InquiryChatMessage[];
    sessions: Session[];
    paymentRequests: PaymentRequest[];
}

export interface UserPermissions {
    canManageUsers: boolean;
    canManageArtists: boolean;
    canViewAnalytics: boolean;
    canAccessArtistDashboard: boolean;
    canCreateDesigns: boolean;
}

export interface User {
  sub: string; // subject ID
  name: string;
  given_name?: string;
  email: string;
  picture: string;
  // Add a password hash for the mock database
  passwordHash: string;
  permissions: UserPermissions;
}

// Payout Types
export type PayoutMethod = 'paypal' | 'venmo' | 'cashapp' | 'bank';

export interface Payout {
    id: number;
    amount: number;
    method: PayoutMethod;
    destination: string; 
    timestamp: number;
    status: 'completed' | 'pending';
}

// Client Portal Link Type
export interface ClientPortalLink {
    id: string;
    artistId: string;
    artistName: string;
    clientName: string;
    clientEmail?: string;
    clientPhone?: string;
    paymentRequest?: {
        amount: number;
        type: PaymentRequest['type'];
    };
    link: string; // The full simulated URL
    createdTimestamp: number;
}

// AI Agent Types
export interface AgentPlanStep {
    id: number;
    description: string;
    status: 'pending' | 'thinking' | 'complete' | 'error';
    result: string | null;
    subAgent: string;
}

export interface AgentThought {
    timestamp: number;
    type: 'plan' | 'log' | 'result' | 'error';
    content: string;
    agentName: string; // e.g., "Main Agent", "User Analyst"
}