/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useRef } from 'react';
// FIX: Updated icon import path to resolve module conflict.
// FIX: Import XIcon to fix 'Cannot find name' error.
import { ImageIcon, CameraIcon, MapPinIcon, MagicWandIcon, BookmarkIcon, XIcon, SparklesIcon, PaperAirplaneIcon, InkBulbIcon, ChevronDownIcon, StarIcon } from './icons/index';
import AdjustmentPanel from './AdjustmentPanel';
import { GENERATION_MODELS, isHuggingFaceAvailable } from '../services/geminiService';
import Editor from './Editor';
import { Inspiration, TattooTransform, ChatMessage, GenerationModelId, ClientPortalLink } from '../types';
import ProgressiveImage from './ProgressiveImage';

interface ControlPanelProps {
  tattooPrompt: string;
  isLoading: boolean;
  chatMessages: ChatMessage[];
  onSendChatMessage: (message: string) => void;
  isChatLoading: boolean;
  selectedGenModel: GenerationModelId;
  setSelectedGenModel: (model: GenerationModelId) => void;
  handleGenerateTattoo: (prompt: string, model: GenerationModelId) => void;
  isGenerating: boolean;
  
  generatedTattoos: string[];
  onSelectTattoo: (tattooUrl: string) => void;
  selectedTattoo: string | null;
  onDeselectTattoo: () => void;
  onSaveInspiration: (imageDataUrl: string) => void;
  inspirations: Inspiration[];
  refinementPrompt: string;
  setRefinementPrompt: (prompt: string) => void;
  handleGenerateRefinement: () => void;
  handleEnhanceRefinementPrompt: () => void;
  isEnhancingPrompt: boolean;
  
  editorContainerRef: React.RefObject<HTMLDivElement>;
  tryOnImageURL: string | null;
  tryOnImageDimensions: {width: number, height: number} | null;

  tryOnUploaderRef: React.RefObject<HTMLInputElement>;
  handleSelectTryOnImage: (files: FileList | null) => void;
  tryOnImage: File | null;
  handleRemoveBackground: () => void;
  tattooTransform: TattooTransform;
  setTattooTransform: React.Dispatch<React.SetStateAction<TattooTransform>>;
  handleVirtualTryOn: () => void;

  finalImage: string | null;
  handleApplyAdjustment: (prompt: string) => void;
  onSaveDesign: () => void;
  saveButtonText: string;
  previousFinalImage: string | null;
  onUndoAdjustment: () => void;

  generatedVideoUrl: string | null;
  onGenerateVideo: (prompt: string) => void;
  onClearVideo: () => void;

  onFindArtists: () => void;
  handleReset: () => void;

  error: string | null;
  clearError: () => void;

  clientPortalInfo: ClientPortalLink | null;
  onSendToArtist: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = (props) => {
  const [userInput, setUserInput] = useState('');
  const [animationPrompt, setAnimationPrompt] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isModelSelectorOpen, setIsModelSelectorOpen] = useState(false);
  const selectorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if(props.selectedTattoo && props.tattooPrompt && !animationPrompt) {
        setAnimationPrompt(props.tattooPrompt);
    }
  }, [props.selectedTattoo, props.tattooPrompt, animationPrompt]);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) {
            setIsModelSelectorOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [selectorRef]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(scrollToBottom, [props.chatMessages, props.isChatLoading]);
  
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (userInput.trim() && !props.isChatLoading) {
      props.onSendChatMessage(userInput);
      setUserInput('');
    }
  };

  const renderVisuals = () => {
    const findModelById = (id: GenerationModelId) => {
      for (const category of GENERATION_MODELS) {
          const found = category.models.find(m => m.id === id);
          if (found) return found;
      }
      return GENERATION_MODELS[0].models[0]; // Fallback
    };
    const selectedModel = findModelById(props.selectedGenModel);

    const generateButtonText = () => {
      if (props.isGenerating) return 'Generating...';
      if (props.selectedGenModel.includes('imagen')) {
          return 'Generate with Imagen';
      }
      if (props.selectedGenModel.includes('diffusion')) {
          return 'Generate with Stable Diffusion';
      }
      return `Generate with ${selectedModel.name}`;
    }

    if (props.error) {
       return (
           <div className="w-full h-full flex items-center justify-center p-8">
             <div className="text-center animate-fade-in bg-red-500/10 border border-red-500/20 p-8 rounded-lg max-w-2xl mx-auto flex flex-col items-center gap-4">
              <h2 className="text-2xl font-bold text-red-300">An Error Occurred</h2>
              <p className="text-md text-red-400">{props.error}</p>
              <button
                  onClick={props.clearError}
                  className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-6 rounded-lg text-md transition-colors"
                >
                  Try Again
              </button>
            </div>
          </div>
        );
    }

    if (props.generatedVideoUrl) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center gap-6 p-4 sm:p-8 overflow-y-auto">
                <div className="w-full text-center">
                    <h2 className="text-2xl sm:text-3xl font-bold text-purple-400 tracking-wide">Your Animation is Ready!</h2>
                    <p className="text-gray-400 mt-1">Press play to see your design come to life.</p>
                </div>
                <div className="w-full aspect-square bg-black/20 rounded-lg overflow-hidden flex items-center justify-center mx-auto max-w-xl shadow-2xl">
                    <video 
                        src={props.generatedVideoUrl} 
                        controls 
                        autoPlay 
                        loop 
                        muted
                        className="max-w-full max-h-full object-contain"
                        key={props.generatedVideoUrl}
                    >
                        Your browser does not support the video tag.
                    </video>
                </div>
            </div>
        );
    }
    
    if (props.finalImage) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center gap-6 p-4 sm:p-8 overflow-y-auto">
                <div className="w-full text-center">
                    <h2 className="text-2xl sm:text-3xl font-bold text-green-400 tracking-wide">Your Tattoo is Ready!</h2>
                    <p className="text-gray-400 mt-1">Here's your virtual try-on. You can make adjustments below.</p>
                </div>
                <div className="w-full aspect-square bg-black/20 rounded-lg overflow-hidden flex items-center justify-center mx-auto max-w-xl shadow-2xl">
                    <img src={props.finalImage} alt="Final tattoo try-on" className="max-w-full max-h-full object-contain" />
                </div>
            </div>
        );
    }

    if (props.tryOnImageURL && props.selectedTattoo) {
      return (
        <div ref={props.editorContainerRef} className="w-full h-full bg-black/20 flex items-center justify-center overflow-hidden p-4">
            <Editor 
              userImageSrc={props.tryOnImageURL}
              tattooImageSrc={props.selectedTattoo}
              transform={props.tattooTransform}
              setTransform={props.setTattooTransform}
              imageDimensions={props.tryOnImageDimensions}
            />
        </div>
      );
    }

    if (props.generatedTattoos.length > 0) {
      return (
        <div className="w-full h-full p-4 sm:p-8 overflow-y-auto">
            <div className="flex justify-center items-center gap-4 mb-6 animate-fade-in">
                <h3 className="text-2xl sm:text-3xl font-semibold text-gray-200">Select a Concept</h3>
                <button
                    onClick={() => props.handleGenerateTattoo(props.tattooPrompt, props.selectedGenModel)}
                    disabled={props.isLoading}
                    className="flex items-center gap-2 bg-white/10 text-amber-300 font-bold py-2 px-5 rounded-lg transition-all duration-200 hover:bg-white/20 hover:text-amber-200 border border-white/10 hover:border-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Generate new concepts with the same prompt"
                >
                    <MagicWandIcon className="w-5 h-5" />
                    Regenerate
                </button>
            </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 md:gap-6 max-w-5xl mx-auto">
            {props.generatedTattoos.map((tattoo, index) => {
              const isSavedAsInspiration = props.inspirations.some(i => i.imageDataUrl === tattoo);
              return (
                <div key={index} className="relative group animate-fade-in cursor-pointer" style={{animationDelay: `${index * 50}ms`}} onClick={() => props.onSelectTattoo(tattoo)}>
                  <ProgressiveImage
                    src={tattoo}
                    alt={`Generated tattoo ${index + 1}`}
                    className="w-full aspect-square rounded-lg transition-all duration-300 group-hover:shadow-2xl group-hover:shadow-amber-500/20 group-hover:scale-105"
                  />
                  <button
                      onClick={(e) => {
                          e.stopPropagation();
                          props.onSaveInspiration(tattoo);
                      }}
                      title={isSavedAsInspiration ? "Remove from inspirations" : "Save as inspiration"}
                      aria-label={isSavedAsInspiration ? "Remove from inspirations" : "Save as inspiration"}
                      className="absolute top-2 right-2 p-2 bg-black/50 rounded-full text-white hover:text-amber-300 transition-all duration-200"
                  >
                      <StarIcon className={`w-5 h-5 ${isSavedAsInspiration ? 'fill-amber-400 text-amber-400' : 'text-white'}`} />
                  </button>
                  <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-lg">
                    <button 
                        onClick={(e) => { e.stopPropagation(); props.onSelectTattoo(tattoo); }}
                        className="bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-5 rounded-lg transition-colors text-base"
                    >
                        Select
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Default: Render chat
    return (
        <div className="h-full flex flex-col">
            <div className="flex-grow p-2 sm:p-4 space-y-4 overflow-y-auto">
                {props.chatMessages.length === 0 && !props.isChatLoading && (
                  <div className="text-center text-gray-500 pt-10">
                    <SparklesIcon className="w-12 h-12 mx-auto mb-2" />
                    <p className="font-semibold">Chat with Genius to design your tattoo.</p>
                    <p className="text-sm">Start by describing an idea.</p>
                  </div>
                )}
                {props.chatMessages.map((msg, index) => (
                  <div key={index} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                    {msg.role === 'assistant' && <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0"><SparklesIcon className="w-5 h-5 text-amber-400"/></div>}
                    <div className={`max-w-md p-3 rounded-xl ${msg.role === 'user' ? 'bg-gray-700 text-gray-200' : 'bg-gray-800 text-gray-300'}`}>
                      <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                      {msg.role === 'assistant' && (
                          <div className="mt-3 flex flex-col gap-2">
                              <div className="relative" ref={selectorRef}>
                                <button
                                    onClick={() => setIsModelSelectorOpen(prev => !prev)}
                                    disabled={props.isGenerating}
                                    className="w-full flex items-center justify-between bg-gray-800 hover:bg-gray-700/80 text-gray-200 font-semibold py-2 px-3 rounded-md transition-colors border border-gray-600/50 disabled:opacity-50"
                                >
                                    <span>{selectedModel.name}</span>
                                    <ChevronDownIcon className={`w-5 h-5 text-gray-400 transition-transform ${isModelSelectorOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {isModelSelectorOpen && (
                                    <div className="absolute bottom-full mb-1 w-full bg-gray-900 border border-gray-700 rounded-md shadow-lg z-10 animate-fade-in">
                                        {GENERATION_MODELS.map(category => (
                                            <div key={category.category}>
                                                <h5 className="px-3 pt-2 pb-1 text-xs font-bold text-gray-500 uppercase">{category.category}</h5>
                                                {category.models.map(model => (
                                                    <button
                                                        key={model.id}
                                                        onClick={() => {
                                                            props.setSelectedGenModel(model.id);
                                                            setIsModelSelectorOpen(false);
                                                        }}
                                                        className="w-full text-left px-3 py-2 text-gray-200 hover:bg-amber-600/50 transition-colors"
                                                    >
                                                        {model.name}
                                                    </button>
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                )}
                              </div>
                              <button
                                  onClick={() => props.handleGenerateTattoo(msg.content, props.selectedGenModel)}
                                  disabled={props.isGenerating}
                                  className="w-full text-xs font-bold text-gray-900 bg-gradient-to-br from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 px-3 py-2 rounded-md flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg disabled:from-gray-600 disabled:to-gray-500 disabled:cursor-not-allowed"
                              >
                                  <MagicWandIcon className="w-4 h-4" />
                                  {generateButtonText()}
                              </button>
                          </div>
                      )}
                    </div>
                  </div>
                ))}
                {props.isChatLoading && (
                  <div className="flex items-start gap-3 animate-fade-in">
                      <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0"><SparklesIcon className="w-5 h-5 text-amber-400"/></div>
                      <div className="max-w-lg p-3 rounded-xl bg-gray-800 flex items-center gap-2">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                      </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
        </div>
    );
  };
  
  const renderControls = () => {
    if (props.generatedVideoUrl) {
        return (
            <div className="w-full max-w-4xl mx-auto animate-fade-in flex justify-center gap-4">
                <button onClick={props.onClearVideo} className="flex items-center justify-center gap-3 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                    <ImageIcon className="w-5 h-5" />
                    Back to Design
                </button>
            </div>
        );
    }

    if (props.finalImage) {
        return (
            <div className="w-full max-w-4xl mx-auto animate-fade-in space-y-4">
                <AdjustmentPanel 
                  onApplyAdjustment={props.handleApplyAdjustment} 
                  isLoading={props.isLoading}
                  onUndo={props.onUndoAdjustment}
                  canUndo={!!props.previousFinalImage}
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <button onClick={props.onSaveDesign} disabled={props.saveButtonText !== 'Save to My Designs'} className="w-full flex items-center justify-center gap-3 bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-6 rounded-lg transition-all shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 active:shadow-inner disabled:from-green-600 disabled:to-green-500 disabled:text-white disabled:cursor-not-allowed">
                        <BookmarkIcon className="w-5 h-5" />
                        {props.saveButtonText}
                    </button>
                    {props.clientPortalInfo ? (
                        <button onClick={props.onSendToArtist} className="w-full flex items-center justify-center gap-3 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors md:col-span-2">
                            <PaperAirplaneIcon className="w-6 h-6" />
                            Send Design to {props.clientPortalInfo.artistName}
                        </button>
                    ) : (
                        <>
                            <button onClick={props.onFindArtists} className="w-full flex items-center justify-center gap-3 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                                <MapPinIcon className="w-6 h-6" />
                                Find an Artist
                            </button>
                            <button onClick={props.handleReset} className="w-full flex items-center justify-center gap-3 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors">
                                <XIcon className="w-5 h-5" />
                                Start Over
                            </button>
                        </>
                    )}
                </div>
            </div>
        );
    }
    
    if (props.selectedTattoo) {
        return (
            <div className="w-full max-w-4xl mx-auto animate-fade-in space-y-4">
                 <div className="p-3 bg-gray-800 rounded-lg flex items-center gap-3">
                    <img src={props.selectedTattoo} alt="Selected tattoo thumbnail" className="w-16 h-16 rounded object-cover" />
                    <div className="flex-1">
                        <h4 className="font-semibold text-gray-200">Refine or Try-On your Design</h4>
                        <p className="text-xs text-gray-400">Use the tools below to perfect your concept.</p>
                    </div>
                    <button onClick={props.onDeselectTattoo} className="p-2 -mr-1 rounded-full hover:bg-white/10" aria-label="Deselect design">
                        <XIcon className="w-5 h-5 text-gray-400" />
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Refinement Column */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-md font-semibold text-gray-300">Refine Design</h4>
                            {isHuggingFaceAvailable && (
                                <button
                                    onClick={props.handleEnhanceRefinementPrompt}
                                    disabled={props.isLoading || props.isEnhancingPrompt || !props.refinementPrompt.trim()}
                                    className="flex items-center gap-1.5 text-sm text-amber-400 hover:text-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    title="Enhance your instructions with AI"
                                >
                                    <SparklesIcon className="w-4 h-4" />
                                    {props.isEnhancingPrompt ? 'Enhancing...' : 'Enhance'}
                                </button>
                            )}
                        </div>
                        <textarea value={props.refinementPrompt} onChange={(e) => props.setRefinementPrompt(e.target.value)} placeholder="e.g., 'make the lines thinner'" rows={2} className="bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition w-full resize-none" disabled={props.isLoading}/>
                        <button onClick={props.handleGenerateRefinement} disabled={props.isLoading || !props.refinementPrompt.trim()} className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-4 rounded-lg transition-all disabled:bg-gray-600">
                            <MagicWandIcon className="w-5 h-5" />
                            {props.isLoading ? 'Working...' : 'Apply Refinement'}
                        </button>
                    </div>
                    {/* Try-On Column */}
                    <div className="space-y-3">
                        <h4 className="text-md font-semibold text-gray-300">Virtual Try-On</h4>
                        
                        {!props.tryOnImage && (
                          <>
                            <p className="text-sm text-gray-400 p-3 bg-gray-900/50 rounded-md border border-gray-700">
                                Upload a photo of the area where you want the tattoo. For best results, use a clear, well-lit image.
                            </p>
                            <input type="file" ref={props.tryOnUploaderRef} className="hidden" accept="image/*" onChange={(e) => props.handleSelectTryOnImage(e.target.files)} />
                            <div className="flex gap-3">
                                <button onClick={() => {props.tryOnUploaderRef.current?.removeAttribute('capture'); props.tryOnUploaderRef.current?.click();}} className="flex-1 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors">
                                    <ImageIcon className="w-5 h-5"/> {props.tryOnImage ? 'Change Photo' : 'Upload Photo'}
                                </button>
                                <button onClick={() => {props.tryOnUploaderRef.current?.setAttribute('capture', 'environment'); props.tryOnUploaderRef.current?.click();}} className="flex-1 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-colors">
                                    <CameraIcon className="w-5 h-5"/> Use Camera
                                </button>
                            </div>
                          </>
                        )}

                        {props.tryOnImage && (
                            <div className="animate-fade-in space-y-4 pt-4 border-t border-gray-700/50">
                                <div>
                                    <h4 className="text-md font-semibold text-gray-300 mb-2">Step 1: Adjust Placement</h4>
                                    <p className="text-sm text-gray-400 p-3 bg-gray-900/50 rounded-md border border-gray-700">Click and drag (or use your finger on mobile) the tattoo in the editor to position, resize, and rotate it.</p>
                                </div>
                        
                                <div>
                                    <button onClick={props.handleVirtualTryOn} disabled={props.isLoading} className="w-full bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-4 px-6 rounded-lg transition-all disabled:from-gray-600 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg">
                                        <SparklesIcon className="w-6 h-6" />
                                        {props.isLoading ? 'Blending with AI...' : 'Step 2: Render AI Try-On'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="pt-4 border-t border-gray-700/50 space-y-3">
                  <h4 className="text-md font-semibold text-gray-300">Animate Design (Experimental)</h4>
                  <textarea 
                      value={animationPrompt} 
                      onChange={(e) => setAnimationPrompt(e.target.value)} 
                      placeholder="e.g., 'The wolf howls and smoke comes out of its mouth'" 
                      rows={2} 
                      className="bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-purple-500 focus:outline-none transition w-full resize-none" 
                      disabled={props.isLoading}
                  />
                  <button 
                      onClick={() => props.onGenerateVideo(animationPrompt)} 
                      disabled={props.isLoading || !animationPrompt.trim()} 
                      className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 px-4 rounded-lg transition-all disabled:bg-gray-600"
                  >
                      <SparklesIcon className="w-5 h-5" />
                      {props.isLoading ? 'Animating...' : 'Generate Animation'}
                  </button>
              </div>
            </div>
        )
    }

    // Default: Chat input
    return (
      <div className="w-full max-w-2xl mx-auto">
        <form onSubmit={handleSend} className="flex items-center gap-3">
            <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="e.g., 'A geometric wolf howling...'"
                className="flex-grow bg-gray-800 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                disabled={props.isChatLoading || props.isGenerating}
            />
            <button
                type="submit"
                disabled={props.isChatLoading || props.isGenerating || !userInput.trim()}
                className="p-3 bg-amber-500 rounded-lg text-gray-900 transition-colors hover:bg-amber-400 disabled:bg-gray-600 disabled:cursor-not-allowed"
                aria-label="Send message"
            >
                <PaperAirplaneIcon className="w-6 h-6"/>
            </button>
        </form>
      </div>
    );
  };


  return (
    <main className="w-full max-w-6xl h-full flex flex-col bg-black/40 border border-amber-500/10 rounded-xl shadow-2xl backdrop-blur-sm overflow-hidden">
        <div className="flex-grow relative bg-black/20">
            {renderVisuals()}
        </div>
        <div className="flex-shrink-0 p-2 sm:p-4 border-t border-amber-500/10 bg-black/30">
            {renderControls()}
        </div>
    </main>
  );
};

export default ControlPanel;