/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback } from 'react';
// FIX: Corrected imports to get types from `types.ts` and functions from `geminiService.ts`.
import { getInquiriesForArtist, getArtistProfile, updateArtistProfile, updateInquiry, getInquiryById } from '../services/geminiService';
import { Artist, Inquiry, User } from '../types';
import Spinner from './Spinner';
import InquiryManager from './InquiryManager';
import ArtistProfileEditor from './ArtistProfileEditor';
import InquiryDetail from './InquiryDetail';
import ArtistPaymentsTab from './ArtistPaymentsTab';
import ClientPortalsTab from './ClientPortalsTab';
import ArtistAssistantTab from './artist/ArtistAssistantTab';
import { MailIcon, UserCircleIcon, CurrencyDollarIcon, LinkIcon, SparklesIcon } from './icons/index';


interface ArtistDashboardProps {
    user: User;
    initialInquiryId?: number | null;
    onClearInitialInquiry: () => void;
}

const ArtistDashboard: React.FC<ArtistDashboardProps> = ({ user, initialInquiryId, onClearInitialInquiry }) => {
    const [activeTab, setActiveTab] = useState<'inquiries' | 'profile' | 'payments' | 'portals' | 'assistant'>('assistant');
    const [inquiries, setInquiries] = useState<Inquiry[]>([]);
    const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
    const [artistProfile, setArtistProfile] = useState<Artist | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const artistId = user?.sub;

    const loadData = useCallback(async (inquiryIdToSelect?: number | null) => {
        if (!artistId) {
            setError("Could not identify the artist. Please sign in again.");
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);
        try {
            const [fetchedInquiries, fetchedProfile] = await Promise.all([
                getInquiriesForArtist(artistId),
                getArtistProfile(artistId),
            ]);

            setInquiries(fetchedInquiries);

            if (!fetchedProfile) {
                const defaultProfile: Artist = {
                    artistId: artistId,
                    artistName: user.name,
                    profilePictureUrl: user.picture,
                    contactInfo: [{ type: 'email', value: user.email }],
                    bookingStatus: 'Inquire for availability',
                    phoneNumber: '',
                    specialties: [],
                };
                await updateArtistProfile(artistId, defaultProfile);
                setArtistProfile(defaultProfile);
            } else {
                setArtistProfile({
                    ...fetchedProfile,
                    profilePictureUrl: fetchedProfile.profilePictureUrl || user.picture
                });
            }
            
            if (inquiryIdToSelect) {
                const inquiryToView = await getInquiryById(inquiryIdToSelect);
                setSelectedInquiry(inquiryToView);
                setActiveTab('inquiries');
                onClearInitialInquiry();
            }

        } catch (err) {
            const message = err instanceof Error ? err.message : "An unknown error occurred";
            setError(`Failed to load artist data: ${message}`);
        } finally {
            setIsLoading(false);
        }
    }, [artistId, user, onClearInitialInquiry]);

    useEffect(() => {
        loadData(initialInquiryId);
    }, [loadData, initialInquiryId]);
    
    const handleUpdateInquiryStatus = async (inquiryId: number, status: Inquiry['status']) => {
        try {
            const updated = await updateInquiry(inquiryId, { status });
            if (updated) {
                setInquiries(prev => 
                    prev.map(inq => inq.id === inquiryId ? updated : inq)
                );
            }
        } catch (err) {
            alert('Failed to update inquiry status. Please try again.');
        }
    };
    
    const handleSaveProfile = async (updatedProfile: Artist) => {
        try {
            const savedProfile = await updateArtistProfile(artistId, updatedProfile);
            setArtistProfile(savedProfile);
            alert('Profile updated successfully!');
            setActiveTab('inquiries');
        } catch (err) {
             alert('Failed to save profile. Please try again.');
        }
    };
    
    const handleSelectInquiry = async (inquiryId: number) => {
        setIsLoading(true);
        const inquiry = await getInquiryById(inquiryId);
        setSelectedInquiry(inquiry);
        setIsLoading(false);
    }
    
    const handleBackToInquiries = () => {
        setSelectedInquiry(null);
        // Refresh inquiry list in case statuses changed
        loadData();
    }
    
    const handleInquiryUpdate = (updatedInquiry: Inquiry) => {
        setSelectedInquiry(updatedInquiry);
        // Also update the master list
        setInquiries(prev => prev.map(i => i.id === updatedInquiry.id ? updatedInquiry : i));
    };

    const handleInquiryListUpdate = (updatedInquiry: Inquiry) => {
        setInquiries(prev => prev.map(i => i.id === updatedInquiry.id ? updatedInquiry : i));
    };

    const renderContent = () => {
        if (isLoading || !artistProfile) {
            return (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                    <Spinner />
                    <p className="mt-4 text-lg text-amber-300 font-semibold">Loading Your Dashboard...</p>
                </div>
            );
        }

        if (error) {
            return <p className="text-red-400 text-center p-8">{error}</p>;
        }
        
        if (activeTab === 'assistant') {
            return <ArtistAssistantTab artistId={artistId} />;
        }
        
        if (activeTab === 'inquiries') {
            if (selectedInquiry) {
                return <InquiryDetail 
                            inquiry={selectedInquiry} 
                            onBack={handleBackToInquiries}
                            onInquiryUpdate={handleInquiryUpdate}
                        />;
            }
            return <InquiryManager 
                        inquiries={inquiries} 
                        onUpdateStatus={handleUpdateInquiryStatus}
                        onSelectInquiry={handleSelectInquiry}
                    />;
        }
        
        if (activeTab === 'profile') {
            return <ArtistProfileEditor profile={artistProfile} onSave={handleSaveProfile} />;
        }

        if (activeTab === 'payments') {
            return <ArtistPaymentsTab inquiries={inquiries} onUpdateInquiry={handleInquiryListUpdate} />;
        }

        if (activeTab === 'portals') {
            return <ClientPortalsTab artist={artistProfile} />;
        }
        
        return null;
    };

    return (
        <div className="w-full max-w-7xl mx-auto h-full flex flex-col bg-gray-900/40 border-t border-amber-500/10">
            <header className="flex-shrink-0 p-4 sm:p-6 border-b border-amber-500/10 bg-black/20">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-100" style={{ fontFamily: "'Cinzel', serif" }}>
                    Artist Dashboard
                </h1>
                <p className="text-gray-400">Manage your client inquiries and public profile.</p>
            </header>

            <div className="flex-shrink-0 px-6 border-b border-amber-500/10 bg-black/20 flex items-center gap-2 overflow-x-auto">
                <button
                    onClick={() => { setActiveTab('assistant'); }}
                    className={`flex items-center gap-2 py-3 px-4 font-semibold border-b-2 transition-all ${activeTab === 'assistant' ? 'border-amber-400 text-amber-400' : 'border-transparent text-gray-400 hover:text-white'}`}
                >
                    <SparklesIcon className="w-5 h-5"/>
                    AI Assistant
                </button>
                <button
                    onClick={() => { setActiveTab('inquiries'); setSelectedInquiry(null); }}
                    className={`flex items-center gap-2 py-3 px-4 font-semibold border-b-2 transition-all ${activeTab === 'inquiries' ? 'border-amber-400 text-amber-400' : 'border-transparent text-gray-400 hover:text-white'}`}
                >
                    <MailIcon className="w-5 h-5"/>
                    Client Inquiries ({inquiries.length})
                </button>
                <button
                    onClick={() => setActiveTab('payments')}
                    className={`flex items-center gap-2 py-3 px-4 font-semibold border-b-2 transition-all ${activeTab === 'payments' ? 'border-amber-400 text-amber-400' : 'border-transparent text-gray-400 hover:text-white'}`}
                >
                    <CurrencyDollarIcon className="w-5 h-5"/>
                    Payments
                </button>
                <button
                    onClick={() => setActiveTab('portals')}
                    className={`flex items-center gap-2 py-3 px-4 font-semibold border-b-2 transition-all ${activeTab === 'portals' ? 'border-amber-400 text-amber-400' : 'border-transparent text-gray-400 hover:text-white'}`}
                >
                    <LinkIcon className="w-5 h-5"/>
                    Client Portals
                </button>
                <button
                    onClick={() => setActiveTab('profile')}
                    className={`flex items-center gap-2 py-3 px-4 font-semibold border-b-2 transition-all ${activeTab === 'profile' ? 'border-amber-400 text-amber-400' : 'border-transparent text-gray-400 hover:text-white'}`}
                >
                    <UserCircleIcon className="w-5 h-5"/>
                    My Profile
                </button>
            </div>

            <main className="flex-grow overflow-y-auto bg-black/10">
                {renderContent()}
            </main>
        </div>
    );
};

export default ArtistDashboard;