/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect } from 'react';
// FIX: Corrected imports to get types from `types.ts` and functions from `geminiService.ts`.
import { getArtistLiveBuzz } from '../services/geminiService';
import { Artist, LiveBuzz } from '../types';
// FIX: Updated icon import path to resolve module conflict.
import { XIcon, ExternalLinkIcon, MailIcon, XSocialIcon } from './icons/index';
import Spinner from './Spinner';

interface ArtistSourcesModalProps {
  isOpen: boolean;
  onClose: () => void;
  artist: Artist | null;
  onStartInquiry: (artist: Artist) => void;
  showInquiryButton: boolean;
}

const ArtistSourcesModal: React.FC<ArtistSourcesModalProps> = ({ isOpen, onClose, artist, onStartInquiry, showInquiryButton }) => {
  const [liveBuzz, setLiveBuzz] = useState<LiveBuzz | null>(null);
  const [isBuzzLoading, setIsBuzzLoading] = useState(false);
  const [buzzError, setBuzzError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLiveBuzz(null);
      setIsBuzzLoading(false);
      setBuzzError(null);
    }
  }, [isOpen, artist]);

  if (!isOpen || !artist) return null;

  const handleGetLiveBuzz = async () => {
    setIsBuzzLoading(true);
    setBuzzError(null);
    try {
      const buzz = await getArtistLiveBuzz(artist.artistName, artist.studioName);
      setLiveBuzz(buzz);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setBuzzError(`Failed to get live buzz. ${errorMessage}`);
      console.error(err);
    } finally {
      setIsBuzzLoading(false);
    }
  };


  return (
    <div 
        className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="artist-sources-title"
    >
      <div 
        className="bg-gray-900 border border-amber-500/20 rounded-xl shadow-2xl w-full max-w-lg flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-700/50 flex justify-between items-start">
            <div>
                <h2 id="artist-sources-title" className="text-2xl font-bold text-amber-400">{artist.artistName}</h2>
                <p className="text-md text-gray-400 font-semibold">{artist.studioName}</p>
            </div>
            <button onClick={onClose} className="p-2 -m-2 rounded-full hover:bg-white/10 transition-colors" aria-label="Close modal">
                <XIcon className="w-6 h-6 text-gray-400" />
            </button>
        </div>
        
        <div className="px-6 py-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Available Sources</h3>
            {artist.sources && artist.sources.length > 0 ? (
                artist.sources.map((source, index) => (
                    <a 
                        key={index} 
                        href={source.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 p-4 rounded-lg transition-colors w-full"
                    >
                        <span className="font-semibold text-gray-200 text-lg">{source.type || 'Portfolio'}</span>
                        <ExternalLinkIcon className="w-5 h-5 text-gray-400" />
                    </a>
                ))
            ) : (
                <p className="text-gray-500 italic p-4 text-center">No online sources were found for this artist.</p>
            )}
        </div>

        <div className="px-6 py-4 space-y-3 border-t border-gray-700/50">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Real-Time Buzz</h3>
          
          {!liveBuzz && !isBuzzLoading && !buzzError && (
             <button
                onClick={handleGetLiveBuzz}
                className="w-full flex items-center justify-center gap-3 bg-gray-800 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors border border-gray-600"
              >
                <XSocialIcon className="w-5 h-5" />
                Get Live Buzz from X
              </button>
          )}

          {isBuzzLoading && (
            <div className="flex justify-center items-center py-8">
              <Spinner />
            </div>
          )}

          {buzzError && (
            <div className="text-center bg-red-500/10 border border-red-500/20 p-4 rounded-lg">
                <p className="text-md text-red-400">{buzzError}</p>
            </div>
          )}

          {liveBuzz && (
            <div className="animate-fade-in space-y-4">
              <div>
                <h4 className="font-semibold text-gray-200">Summary</h4>
                <p className="text-gray-400 italic">"{liveBuzz.summary}"</p>
              </div>

              {liveBuzz.recentMentions.length > 0 && (
                <div>
                    <h4 className="font-semibold text-gray-200 mb-2">Recent Mentions on X</h4>
                    <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                      {liveBuzz.recentMentions.map((mention, index) => (
                        <div key={index} className="bg-gray-800/70 p-3 rounded-lg">
                            <div className="flex items-start gap-2">
                                {mention.sentiment && (
                                    <div
                                        className={`mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                                            mention.sentiment === 'Positive' ? 'bg-green-400' :
                                            mention.sentiment === 'Negative' ? 'bg-red-400' : 'bg-gray-400'
                                        }`}
                                        title={`Sentiment: ${mention.sentiment}`}
                                    ></div>
                                )}
                                <p className="text-gray-300 text-sm mb-2 line-clamp-4 flex-1">"{mention.text}"</p>
                            </div>
                            <a href={mention.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1 ml-5">
                                View Post <ExternalLinkIcon className="w-3 h-3"/>
                            </a>
                        </div>
                      ))}
                    </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-6 mt-2 border-t border-gray-700/50">
            <button
                onClick={() => onStartInquiry(artist)}
                disabled={!showInquiryButton}
                className="w-full flex items-center justify-center gap-3 bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-4 px-6 rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner text-lg disabled:from-gray-600 disabled:to-gray-500 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed"
                title={!showInquiryButton ? "You must have a finalized design and be logged in to contact an artist." : ""}
            >
                <MailIcon className="w-6 h-6" />
                Contact Artist for this Design
            </button>
        </div>
      </div>
    </div>
  );
};

export default ArtistSourcesModal;
