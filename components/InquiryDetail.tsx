/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
// FIX: Corrected import to get type from `types.ts`.
import { Inquiry } from '../types';
import ChatPane from './ChatPane';
import SessionManager from './SessionManager';
import PaymentManager from './PaymentManager';
// FIX: Updated icon import path to resolve module conflict.
import { XIcon } from './icons/index';

interface InquiryDetailProps {
    inquiry: Inquiry;
    onBack: () => void;
    onInquiryUpdate: (updatedInquiry: Inquiry) => void;
}

const InquiryDetail: React.FC<InquiryDetailProps> = ({ inquiry, onBack, onInquiryUpdate }) => {

    const inquiryDate = new Date(inquiry.timestamp).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    return (
        <div className="h-full flex flex-col bg-black/30">
            <header className="flex-shrink-0 p-4 flex justify-between items-center border-b border-gray-700/50 bg-gray-900/50">
                <div>
                    <h2 className="text-xl font-bold text-amber-400">Inquiry from {inquiry.clientName}</h2>
                    <p className="text-sm text-gray-400">Received on {inquiryDate}</p>
                </div>
                <button onClick={onBack} className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                    <XIcon className="w-5 h-5" />
                    Close
                </button>
            </header>
            <div className="flex-grow flex overflow-hidden">
                {/* Left Column: Info & Design */}
                <div className="w-1/4 flex-shrink-0 p-4 border-r border-gray-700/50 overflow-y-auto space-y-6">
                    <div>
                        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Client Details</h3>
                        <div className="space-y-1 text-sm">
                            <p><span className="font-semibold text-gray-300">Name:</span> {inquiry.clientName}</p>
                        </div>
                    </div>
                     <div>
                        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Original Prompt</h3>
                        <p className="text-sm text-gray-300 bg-gray-800/50 p-2 rounded-md">"{inquiry.designPrompt}"</p>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Design Assets</h3>
                        <div className="space-y-4">
                            <div>
                                <h4 className="text-xs text-gray-500 mb-1 text-center">Virtual Try-On</h4>
                                <img src={inquiry.finalImageDataUrl} alt="Final try-on" className="w-full rounded-md aspect-square object-cover" />
                            </div>
                            <div>
                                <h4 className="text-xs text-gray-500 mb-1 text-center">Base Concept</h4>
                                <img src={inquiry.selectedTattooDataUrl} alt="Base concept" className="w-full rounded-md aspect-square object-cover" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Center Column: Chat */}
                <div className="flex-1 flex flex-col min-w-0">
                    <ChatPane inquiry={inquiry} onMessageSent={onInquiryUpdate}/>
                </div>

                {/* Right Column: Sessions & Payments */}
                <div className="w-1/4 flex-shrink-0 p-4 border-l border-gray-700/50 overflow-y-auto space-y-6">
                    <SessionManager inquiry={inquiry} onUpdate={onInquiryUpdate} />
                    <PaymentManager inquiry={inquiry} onUpdate={onInquiryUpdate} />
                </div>
            </div>
        </div>
    );
};

export default InquiryDetail;
