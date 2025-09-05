/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect } from 'react';
import { Artist, ClientPortalLink, PaymentRequest } from '../types';
import { createClientPortalLink, getClientPortalLinksForArtist } from '../services/geminiService';
import { LinkIcon, PhoneIcon, MailIcon, CurrencyDollarIcon } from './icons/index';

interface ClientPortalsTabProps {
    artist: Artist;
}

const ClientPortalsTab: React.FC<ClientPortalsTabProps> = ({ artist }) => {
    const [links, setLinks] = useState<ClientPortalLink[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    
    // Form state
    const [clientName, setClientName] = useState('');
    const [clientEmail, setClientEmail] = useState('');
    const [clientPhone, setClientPhone] = useState('');
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentType, setPaymentType] = useState<PaymentRequest['type']>('deposit');

    const [actionStatus, setActionStatus] = useState<{id: string, type: 'copy' | 'email' | 'sms'} | null>(null);

    useEffect(() => {
        const fetchLinks = async () => {
            setIsLoading(true);
            const fetchedLinks = await getClientPortalLinksForArtist(artist.artistId);
            setLinks(fetchedLinks);
            setIsLoading(false);
        };
        fetchLinks();
    }, [artist.artistId]);

    const handleGenerateLink = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!clientName.trim() || (!clientEmail.trim() && !clientPhone.trim())) {
            alert('Please provide a client name and either an email or a phone number.');
            return;
        }
        if (isGenerating) return;
        
        setIsGenerating(true);
        try {
            const newLink = await createClientPortalLink({
                artistId: artist.artistId,
                artistName: artist.artistName,
                clientName,
                clientEmail: clientEmail.trim() || undefined,
                clientPhone: clientPhone.trim() || undefined,
                paymentRequest: showPaymentForm && paymentAmount 
                    ? { amount: parseFloat(paymentAmount), type: paymentType }
                    : undefined,
            });
            setLinks(prev => [newLink, ...prev]);
            // Reset form
            setClientName('');
            setClientEmail('');
            setClientPhone('');
            setPaymentAmount('');
            setShowPaymentForm(false);
            setPaymentType('deposit');
        } catch (err) {
            console.error(err);
            alert('Failed to generate client link. Please try again.');
        } finally {
            setIsGenerating(false);
        }
    };
    
    const handleActionClick = (type: 'copy' | 'email' | 'sms', link: ClientPortalLink) => {
        switch (type) {
            case 'copy':
                navigator.clipboard.writeText(link.link);
                break;
            case 'email':
                alert(`Portal link sent to ${link.clientEmail} (simulated).`);
                break;
            case 'sms':
                alert(`Portal link sent to ${link.clientPhone} (simulated).`);
                break;
        }
        setActionStatus({ id: link.id, type });
        setTimeout(() => setActionStatus(null), 2000);
    };

    return (
        <div className="animate-fade-in space-y-8 p-4 sm:p-8">
            <div>
                <h2 className="text-2xl font-bold text-amber-400">Client Design Portals</h2>
                <p className="text-gray-400 mt-1 max-w-2xl">
                    Generate unique links to send to your clients. Each link opens a simplified version of the AI Studio, allowing your client to create a design and send it directly back to you for booking and payment.
                </p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                     <form onSubmit={handleGenerateLink} className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-gray-200">Generate New Link</h3>
                        <div>
                            <label htmlFor="clientName" className="block text-sm font-medium text-gray-300 mb-1">Client Name*</label>
                            <input
                                type="text"
                                id="clientName"
                                value={clientName}
                                onChange={(e) => setClientName(e.target.value)}
                                placeholder="e.g., Alex Johnson"
                                required
                                className="w-full bg-gray-900 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            />
                        </div>
                         <div>
                            <label htmlFor="clientEmail" className="block text-sm font-medium text-gray-300 mb-1">Client Email</label>
                            <input
                                type="email"
                                id="clientEmail"
                                value={clientEmail}
                                onChange={(e) => setClientEmail(e.target.value)}
                                placeholder="e.g., alex.j@example.com"
                                className="w-full bg-gray-900 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            />
                        </div>
                        <div className="text-center text-xs font-bold text-gray-500">OR</div>
                        <div>
                            <label htmlFor="clientPhone" className="block text-sm font-medium text-gray-300 mb-1">Client Phone</label>
                            <input
                                type="tel"
                                id="clientPhone"
                                value={clientPhone}
                                onChange={(e) => setClientPhone(e.target.value)}
                                placeholder="e.g., (555) 123-4567"
                                className="w-full bg-gray-900 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            />
                        </div>

                        <div className="pt-2 border-t border-gray-700/50">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input 
                                    type="checkbox"
                                    checked={showPaymentForm}
                                    onChange={() => setShowPaymentForm(!showPaymentForm)}
                                    className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                                />
                                <span className="text-sm font-medium text-gray-300">Add Initial Payment Request</span>
                            </label>
                        </div>
                        
                        {showPaymentForm && (
                            <div className="p-4 bg-gray-900/50 rounded-lg space-y-3 border border-gray-700 animate-fade-in">
                                <div>
                                    <label htmlFor="paymentType" className="block text-xs font-medium text-gray-400 mb-1">Payment Type</label>
                                    <select
                                        id="paymentType"
                                        value={paymentType}
                                        onChange={(e) => setPaymentType(e.target.value as PaymentRequest['type'])}
                                        className="w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-2 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                                    >
                                        <option value="deposit">Deposit</option>
                                        <option value="partial">Partial Payment</option>
                                        <option value="full">Full Payment</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="paymentAmount" className="block text-xs font-medium text-gray-400 mb-1">Amount</label>
                                    <div className="relative">
                                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                        <span className="text-gray-400">$</span>
                                        </div>
                                        <input
                                            type="number"
                                            id="paymentAmount"
                                            value={paymentAmount}
                                            onChange={(e) => setPaymentAmount(e.target.value)}
                                            placeholder="100"
                                            min="0"
                                            step="1"
                                            required
                                            className="w-full bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-2 pl-7 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isGenerating}
                            className="w-full flex items-center justify-center gap-2 bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-5 rounded-lg transition-all shadow-lg hover:shadow-xl active:scale-95 disabled:from-gray-600 disabled:cursor-not-allowed"
                        >
                            <LinkIcon className="w-5 h-5" />
                            {isGenerating ? 'Generating...' : 'Generate Link'}
                        </button>
                    </form>
                </div>
                <div className="lg:col-span-2">
                    <h3 className="text-xl font-bold text-gray-200 mb-4">Generated Links</h3>
                    <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg overflow-hidden">
                        {isLoading ? (
                            <p className="text-center text-gray-400 py-16">Loading links...</p>
                        ) : links.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left min-w-[600px]">
                                    <thead className="bg-gray-900/50">
                                        <tr>
                                            <th className="p-4 text-sm font-semibold text-gray-300">Client</th>
                                            <th className="p-4 text-sm font-semibold text-gray-300">Date Generated</th>
                                            <th className="p-4 text-sm font-semibold text-gray-300">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-700/50">
                                        {links.map(link => (
                                            <tr key={link.id} className="hover:bg-gray-800">
                                                <td className="p-4 text-gray-200">
                                                    <span className="font-semibold">{link.clientName}</span>
                                                    <div className="text-xs text-gray-500 mt-1 space-y-1">
                                                        {link.clientEmail && <div className="flex items-center gap-1.5"><MailIcon className="w-3 h-3"/> {link.clientEmail}</div>}
                                                        {link.clientPhone && <div className="flex items-center gap-1.5"><PhoneIcon className="w-3 h-3"/> {link.clientPhone}</div>}
                                                        {link.paymentRequest && <div className="flex items-center gap-1.5 text-green-400"><CurrencyDollarIcon className="w-3 h-3"/> ${link.paymentRequest.amount} {link.paymentRequest.type}</div>}
                                                    </div>
                                                </td>
                                                <td className="p-4 text-gray-400">{new Date(link.createdTimestamp).toLocaleDateString()}</td>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-2">
                                                        <button 
                                                            onClick={() => handleActionClick('copy', link)}
                                                            className="flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-3 rounded-lg transition-colors text-xs"
                                                        >
                                                            <LinkIcon className="w-4 h-4"/>
                                                            {actionStatus?.id === link.id && actionStatus.type === 'copy' ? 'Copied!' : 'Copy'}
                                                        </button>
                                                        {link.clientEmail && (
                                                            <button 
                                                                onClick={() => handleActionClick('email', link)}
                                                                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-3 rounded-lg transition-colors text-xs"
                                                            >
                                                                <MailIcon className="w-4 h-4"/>
                                                                {actionStatus?.id === link.id && actionStatus.type === 'email' ? 'Sent!' : 'Email'}
                                                            </button>
                                                        )}
                                                        {link.clientPhone && (
                                                            <button 
                                                                onClick={() => handleActionClick('sms', link)}
                                                                className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 text-white font-bold py-2 px-3 rounded-lg transition-colors text-xs"
                                                            >
                                                                <PhoneIcon className="w-4 h-4"/>
                                                                {actionStatus?.id === link.id && actionStatus.type === 'sms' ? 'Sent!' : 'Text'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                             <div className="text-center text-gray-500 py-16">
                                <LinkIcon className="w-16 h-16 mx-auto mb-2 text-gray-700/80" />
                                <p className="font-semibold">No client links created yet.</p>
                                <p className="text-sm">Use the form to generate your first link.</p>
                             </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClientPortalsTab;