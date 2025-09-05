/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { Inquiry } from '../types';
// FIX: Updated icon import path to resolve module conflict.
import { CheckCircleIcon, ClockIcon, InformationCircleIcon, MailIcon, XCircleIcon } from './icons/index';

interface InquiryManagerProps {
    inquiries: Inquiry[];
    onUpdateStatus: (inquiryId: number, status: Inquiry['status']) => void;
    onSelectInquiry: (inquiryId: number) => void;
}

const InquiryCard: React.FC<{ inquiry: Inquiry; onUpdateStatus: InquiryManagerProps['onUpdateStatus']; onSelectInquiry: InquiryManagerProps['onSelectInquiry']}> = ({ inquiry, onUpdateStatus, onSelectInquiry }) => {
    
    const getStatusInfo = () => {
        switch(inquiry.status) {
            case 'new': return { text: 'New', color: 'bg-blue-500', icon: <MailIcon className="w-4 h-4" /> };
            case 'accepted': return { text: 'Accepted', color: 'bg-green-500', icon: <CheckCircleIcon className="w-4 h-4" /> };
            case 'declined': return { text: 'Declined', color: 'bg-red-500', icon: <XCircleIcon className="w-4 h-4" /> };
            case 'info_requested': return { text: 'Info Requested', color: 'bg-yellow-500', icon: <InformationCircleIcon className="w-4 h-4" /> };
            default: return { text: 'Unknown', color: 'bg-gray-500', icon: <ClockIcon className="w-4 h-4" /> };
        }
    };
    
    const statusInfo = getStatusInfo();
    const inquiryDate = new Date(inquiry.timestamp).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
    });
    const firstMessage = inquiry.chatHistory[0]?.content || 'No message provided.';

    return (
        <div 
            className="bg-gray-800/50 border border-gray-700/50 rounded-lg overflow-hidden flex flex-col md:flex-row transition-all duration-200 hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-900/10 cursor-pointer"
            onClick={() => onSelectInquiry(inquiry.id)}
            role="button"
            tabIndex={0}
            onKeyPress={(e) => e.key === 'Enter' && onSelectInquiry(inquiry.id)}
        >
            <div className="flex-1 p-5">
                <div className="flex justify-between items-start mb-3">
                    <div>
                        <h3 className="text-xl font-bold text-amber-400">{inquiry.clientName}</h3>
                        <p className="text-sm text-gray-400">{inquiry.clientEmail}</p>
                    </div>
                    <div className={`flex items-center gap-2 text-xs font-bold text-white px-3 py-1 rounded-full ${statusInfo.color}`}>
                        {statusInfo.icon}
                        <span>{statusInfo.text}</span>
                    </div>
                </div>
                
                <p className="text-sm text-gray-500 mb-4">{inquiryDate}</p>
                
                <div className="bg-gray-900/50 p-3 rounded-md border border-gray-700">
                    <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Initial Message</h4>
                    <p className="text-gray-300 text-base line-clamp-3">{firstMessage}</p>
                </div>
            </div>
            <div className="md:w-64 flex-shrink-0 p-5 bg-black/20 flex flex-col gap-4">
                 <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider text-center mb-2">Design Concept</h4>
                <div className="grid grid-cols-2 gap-2">
                    <img src={inquiry.selectedTattooDataUrl} alt="Original tattoo concept" className="w-full rounded-md aspect-square object-cover" title="Original Concept"/>
                    <img src={inquiry.finalImageDataUrl} alt="Final tattoo try-on" className="w-full rounded-md aspect-square object-cover" title="Virtual Try-On"/>
                </div>
            </div>
        </div>
    );
};

const InquiryManager: React.FC<InquiryManagerProps> = ({ inquiries, onUpdateStatus, onSelectInquiry }) => {
    if (inquiries.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                <MailIcon className="w-20 h-20 text-gray-700/50 mb-4" />
                <h2 className="text-2xl font-bold text-gray-400">No Inquiries Yet</h2>
                <p className="mt-1 max-w-md text-gray-500">
                    When a client sends you a request about a design, it will appear here.
                </p>
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-8 space-y-6">
            {inquiries.map(inquiry => (
                <InquiryCard key={inquiry.id} inquiry={inquiry} onUpdateStatus={onUpdateStatus} onSelectInquiry={onSelectInquiry} />
            ))}
        </div>
    );
};

export default InquiryManager;