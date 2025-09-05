/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useRef } from 'react';
import { User, Inquiry, PaymentRequest, Artist } from '../types';
import { getInquiriesForClient, getArtistProfile, addMessageToInquiry, updatePaymentRequestStatus } from '../services/geminiService';
import Spinner from './Spinner';
import ClientPaymentModal from './ClientPaymentModal';
import { BookmarkIcon, XIcon, MailIcon, ImageIcon, CurrencyDollarIcon, PaperAirplaneIcon, ChatBubbleLeftRightIcon } from './icons/index';

interface MyDesignsGalleryProps {
  user: User | null;
  onClose: () => void;
}

const MyDesignsGallery: React.FC<MyDesignsGalleryProps> = ({ user, onClose }) => {
    const [inquiries, setInquiries] = useState<Inquiry[]>([]);
    const [artistProfiles, setArtistProfiles] = useState<{[key: string]: Artist}>({});
    const [isLoading, setIsLoading] = useState(true);
    const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
    const [activeDetailTab, setActiveDetailTab] = useState<'design' | 'messages' | 'payments'>('design');
    
    // Messaging state
    const [newMessage, setNewMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Payment state
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [paymentToProcess, setPaymentToProcess] = useState<PaymentRequest | null>(null);

    useEffect(() => {
        const loadPortalData = async () => {
            if (!user) {
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            try {
                const clientInquiries = await getInquiriesForClient(user.sub);
                setInquiries(clientInquiries);

                const artistIds = [...new Set(clientInquiries.map(i => i.artistId))];
                const profiles: {[key: string]: Artist} = {};
                for (const id of artistIds) {
                    const profile = await getArtistProfile(id);
                    if (profile) {
                        profiles[id] = profile;
                    }
                }
                setArtistProfiles(profiles);

                if (clientInquiries.length > 0) {
                    setSelectedInquiry(clientInquiries[0]);
                }

            } catch (error) {
                console.error("Failed to load client portal data", error);
            } finally {
                setIsLoading(false);
            }
        };
        loadPortalData();
    }, [user]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [selectedInquiry?.chatHistory, isSending]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedInquiry || isSending) return;

        setIsSending(true);
        try {
            const updatedInquiry = await addMessageToInquiry(selectedInquiry.id, {
                sender: 'client',
                content: newMessage
            });
            const updateInquiryInList = (inq: Inquiry) => inq.id === updatedInquiry.id ? updatedInquiry : inq;
            setInquiries(prev => prev.map(updateInquiryInList));
            setSelectedInquiry(updatedInquiry);
            setNewMessage('');
        } catch (error) {
            alert('Failed to send message.');
        } finally {
            setIsSending(false);
        }
    };
    
    const handlePayNow = (payment: PaymentRequest) => {
        setPaymentToProcess(payment);
        setPaymentModalOpen(true);
    };

    const handlePaymentSuccess = async () => {
        if (!selectedInquiry || !paymentToProcess) return;
        try {
            const updatedInquiry = await updatePaymentRequestStatus(selectedInquiry.id, paymentToProcess.id, 'paid');
            const updateInquiryInList = (inq: Inquiry) => inq.id === updatedInquiry.id ? updatedInquiry : inq;
            setInquiries(prev => prev.map(updateInquiryInList));
            setSelectedInquiry(updatedInquiry);
        } catch (error) {
            alert('There was an issue updating payment status.');
        } finally {
            setPaymentModalOpen(false);
            setPaymentToProcess(null);
        }
    };

    const renderDetailContent = () => {
        if (!selectedInquiry) {
             return (
                <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
                    <MailIcon className="w-20 h-20 text-gray-700/50 mb-4" />
                    <h3 className="text-2xl font-bold text-gray-400">Select a project</h3>
                    <p className="mt-1">Your conversations, designs, and payments will appear here.</p>
                </div>
            )
        }
        
        const artist = artistProfiles[selectedInquiry.artistId];

        switch (activeDetailTab) {
            case 'design': return (
                <div className="p-6 space-y-6">
                    <h3 className="text-xl font-bold text-gray-200">Design Assets</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Final Try-On</h4>
                            <img src={selectedInquiry.finalImageDataUrl} alt="Final try-on" className="w-full rounded-lg aspect-square object-cover bg-black/20" />
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Original Concept</h4>
                            <img src={selectedInquiry.selectedTattooDataUrl} alt="Original concept" className="w-full rounded-lg aspect-square object-cover bg-black/20" />
                        </div>
                    </div>
                </div>
            );
            case 'messages': return (
                <div className="flex flex-col h-full bg-gray-900/50">
                    <div className="flex-grow p-4 space-y-4 overflow-y-auto">
                        {selectedInquiry.chatHistory.map((msg, index) => (
                            <div key={index} className={`flex items-start gap-3 ${msg.sender === 'client' ? 'justify-end' : ''}`}>
                                {msg.sender === 'artist' && <img src={artist?.profilePictureUrl} alt={artist?.artistName} className="w-8 h-8 rounded-full flex-shrink-0" />}
                                <div className={`max-w-md p-3 rounded-xl ${msg.sender === 'client' ? 'bg-amber-600 text-white' : 'bg-gray-700 text-gray-200'}`}>
                                    <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                                    <p className="text-xs opacity-60 text-right mt-1">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>
                    <div className="p-4 border-t border-gray-700/50 bg-gray-900">
                        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                            <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder={`Message ${artist.artistName}...`}
                                className="flex-grow bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition" disabled={isSending} />
                            <button type="submit" disabled={isSending || !newMessage.trim()}
                                className="p-3 bg-amber-500 rounded-lg text-gray-900 transition-colors hover:bg-amber-400 disabled:bg-gray-600 disabled:cursor-not-allowed">
                                <PaperAirplaneIcon className="w-6 h-6"/>
                            </button>
                        </form>
                    </div>
                </div>
            );
            case 'payments': return (
                <div className="p-6 space-y-4">
                    <h3 className="text-xl font-bold text-gray-200">Payment Requests from {artist.artistName}</h3>
                    {selectedInquiry.paymentRequests.length > 0 ? (
                        selectedInquiry.paymentRequests.map(req => (
                             <div key={req.id} className={`p-4 rounded-lg flex items-center justify-between gap-4 ${req.status === 'paid' ? 'bg-green-500/10' : 'bg-gray-800/60'}`}>
                                <div>
                                    <p className="font-semibold text-gray-200 text-lg">${req.amount.toFixed(2)} - {req.description}</p>
                                    <p className="text-xs text-gray-400 mt-1">Type: <span className="capitalize font-semibold">{req.type}</span> | Requested: {new Date(req.createdTimestamp).toLocaleDateString()}</p>
                                </div>
                                {req.status === 'pending' && <button onClick={() => handlePayNow(req)} className="bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-5 rounded-lg transition-colors">Pay Now</button>}
                                {req.status === 'paid' && <span className="text-sm font-bold px-3 py-1.5 rounded-full bg-green-500/20 text-green-300">Paid</span>}
                                {req.status === 'cancelled' && <span className="text-sm font-bold px-3 py-1.5 rounded-full bg-gray-500/20 text-gray-300">Cancelled</span>}
                            </div>
                        ))
                    ) : (
                        <p className="text-gray-500 text-center pt-8">No payment requests for this project yet.</p>
                    )}
                </div>
            );
        }
    };
    
    if (isLoading) {
        return <div className="w-full h-full flex items-center justify-center"><Spinner /></div>
    }
  
    return (
        <div className="w-full h-full flex flex-col animate-fade-in bg-gray-900/40">
            <header className="flex-shrink-0 p-4 sm:p-6 flex items-center justify-between gap-4 border-b border-amber-500/10 bg-black/20">
                <div className="flex items-center gap-3">
                    <BookmarkIcon className="w-7 h-7 sm:w-8 sm:h-8 text-amber-400" />
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-100">Client Portal</h2>
                        <p className="text-gray-400">Your projects, messages, and payments.</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 transition-colors" aria-label="Close client portal">
                    <XIcon className="w-6 h-6 text-gray-400" />
                </button>
            </header>

            <div className="flex-grow flex overflow-hidden">
                <aside className="w-1/4 flex-shrink-0 bg-black/20 border-r border-amber-500/10 flex flex-col">
                    <h3 className="p-4 text-sm font-semibold text-gray-400 uppercase tracking-wider flex-shrink-0">Your Projects</h3>
                    <div className="flex-grow overflow-y-auto">
                        {inquiries.length > 0 ? inquiries.map(inq => {
                            const artist = artistProfiles[inq.artistId];
                            return (
                                <button key={inq.id} onClick={() => setSelectedInquiry(inq)}
                                    className={`w-full text-left p-4 flex items-center gap-3 border-l-4 transition-colors ${selectedInquiry?.id === inq.id ? 'bg-amber-500/10 border-amber-500' : 'border-transparent hover:bg-white/5'}`}>
                                    <img src={artist?.profilePictureUrl} alt={artist?.artistName} className="w-10 h-10 rounded-full object-cover" />
                                    <div>
                                        <p className="font-semibold text-gray-200">{artist?.artistName}</p>
                                        <p className="text-xs text-gray-400 line-clamp-1">"{inq.designPrompt}"</p>
                                    </div>
                                </button>
                            );
                        }) : (
                            <div className="p-4 text-center text-sm text-gray-500">You have no active projects.</div>
                        )}
                    </div>
                </aside>
                
                <main className="flex-1 flex flex-col overflow-hidden">
                    {selectedInquiry && (
                        <>
                            <div className="flex-shrink-0 px-6 border-b border-amber-500/10 bg-black/20 flex items-center gap-2">
                                <button onClick={() => setActiveDetailTab('design')} className={`flex items-center gap-2 py-3 px-4 font-semibold border-b-2 transition-all ${activeDetailTab === 'design' ? 'border-amber-400 text-amber-400' : 'border-transparent text-gray-400 hover:text-white'}`}>
                                    <ImageIcon className="w-5 h-5"/> Design
                                </button>
                                <button onClick={() => setActiveDetailTab('messages')} className={`flex items-center gap-2 py-3 px-4 font-semibold border-b-2 transition-all ${activeDetailTab === 'messages' ? 'border-amber-400 text-amber-400' : 'border-transparent text-gray-400 hover:text-white'}`}>
                                    <ChatBubbleLeftRightIcon className="w-5 h-5"/> Messages
                                </button>
                                <button onClick={() => setActiveDetailTab('payments')} className={`flex items-center gap-2 py-3 px-4 font-semibold border-b-2 transition-all ${activeDetailTab === 'payments' ? 'border-amber-400 text-amber-400' : 'border-transparent text-gray-400 hover:text-white'}`}>
                                    <CurrencyDollarIcon className="w-5 h-5"/> Payments
                                </button>
                            </div>
                            <div className="flex-grow overflow-y-auto">
                                {renderDetailContent()}
                            </div>
                        </>
                    )}
                    {!selectedInquiry && renderDetailContent()}
                </main>
            </div>
            
            <ClientPaymentModal 
                isOpen={paymentModalOpen}
                onClose={() => setPaymentModalOpen(false)}
                paymentRequest={paymentToProcess}
                onPaymentSuccess={handlePaymentSuccess}
            />
        </div>
    );
};

export default MyDesignsGallery;