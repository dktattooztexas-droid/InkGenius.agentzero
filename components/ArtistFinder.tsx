/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Artist, GroundingChunk, SavedDesign, Inspiration } from '../types';
import { MapPinIcon, XIcon, AtSymbolIcon, UploadIcon, TrendingUpIcon, ImageIcon, ChevronDownIcon, SparklesIcon } from './icons/index';
import ArtistCard from './ArtistCard';
import Spinner from './Spinner';
import ArtistFilterPanel from './ArtistFilterPanel';

interface ImagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string | null;
}

const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({ isOpen, onClose, imageUrl }) => {
  if (!isOpen || !imageUrl) return null;

  return (
    <div
      className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image Preview"
    >
      <div
        className="relative w-full h-full max-w-4xl max-h-[85vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img src={imageUrl} alt="Portfolio preview" className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
        <button
          onClick={onClose}
          className="absolute -top-2 -right-2 p-2 bg-gray-800/80 rounded-full text-white hover:bg-gray-700 transition-colors z-10"
          aria-label="Close image preview"
        >
          <XIcon className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

interface ArtistFinderProps {
    onClose: () => void;
    onFindArtists: (location: string, styles: string[], radius: number) => Promise<void>;
    onFindArtistByUrlOrHandle: (query: string) => void;
    onFindArtistByImage: (file: File) => void;
    onFindArtistsByStyle: (search: { prompt?: string; image?: string }) => void;
    foundArtists: Artist[];
    citations: GroundingChunk[];
    isFinding: boolean;
    specificArtistLoadingMessage: string;
    error: string | null;
    clearError: () => void;
    onSelectArtist: (artist: Artist) => void;
    onFindMoreArtists: () => void;
    isFindingMore: boolean;
    initialLocation: string;
    initialStyles: string[];
    initialRadius: number;
    isImagePreviewOpen: boolean;
    onOpenImagePreview: (url: string) => void;
    onCloseImagePreview: () => void;
    previewImageUrl: string | null;
    artistSortOrder: 'default' | 'experience' | 'rating';
    setArtistSortOrder: (order: 'default' | 'experience' | 'rating') => void;
    artistBookingStatusFilter: 'all' | 'open' | 'closed';
    setArtistBookingStatusFilter: (status: 'all' | 'open' | 'closed') => void;
    artistFilterStyles: string[];
    setArtistFilterStyles: (styles: string[]) => void;
    savedDesigns: SavedDesign[];
    inspirations: Inspiration[];
}

const TabButton: React.FC<{ icon: React.FC<{className?:string}>, label: string, isActive: boolean, onClick: () => void }> = ({ icon: Icon, label, isActive, onClick }) => (
    <button
        onClick={onClick}
        className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm font-semibold transition-colors border-b-2 ${
            isActive
            ? 'border-amber-500 text-amber-400'
            : 'border-transparent text-gray-400 hover:bg-white/5 hover:text-gray-200'
        }`}
    >
        <Icon className="w-5 h-5"/>
        <span>{label}</span>
    </button>
);

const ArtistFinder: React.FC<ArtistFinderProps> = ({ 
    onClose, 
    onFindArtists, 
    onFindArtistByUrlOrHandle, 
    onFindArtistByImage,
    onFindArtistsByStyle,
    foundArtists, 
    citations, 
    isFinding, 
    specificArtistLoadingMessage, 
    error, 
    clearError, 
    onSelectArtist, 
    onFindMoreArtists, 
    isFindingMore, 
    initialLocation, 
    initialStyles, 
    initialRadius, 
    isImagePreviewOpen, 
    onOpenImagePreview, 
    onCloseImagePreview, 
    previewImageUrl, 
    artistSortOrder, 
    setArtistSortOrder, 
    artistBookingStatusFilter, 
    setArtistBookingStatusFilter,
    artistFilterStyles,
    setArtistFilterStyles,
    savedDesigns,
    inspirations
}) => {
    const [location, setLocation] = useState(initialLocation);
    const [radius, setRadius] = useState<number>(initialRadius);
    const [artistProfileQuery, setArtistProfileQuery] = useState('');
    const [styleQuery, setStyleQuery] = useState('');
    const [selectedStyleImage, setSelectedStyleImage] = useState<string | null>(null);
    const artistImageUploaderRef = useRef<HTMLInputElement>(null);
    const [activeTab, setActiveTab] = useState<'location' | 'style' | 'profile' | 'image'>('location');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterRef = useRef<HTMLDivElement>(null);


    useEffect(() => {
        // Clear previous errors when the component mounts or inputs change
        clearError();
    }, [location, radius, artistProfileQuery, clearError]);
    
    useEffect(() => {
        // If initial location is provided from the workspace, run a search automatically
        if (initialLocation && foundArtists.length === 0 && !isFinding) {
            setActiveTab('location');
            onFindArtists(initialLocation, initialStyles, initialRadius);
        }
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
                setIsFilterOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const filteredAndSortedArtists = useMemo(() => {
        let result = [...foundArtists];

        // Filter by booking status
        if (artistBookingStatusFilter !== 'all') {
            result = result.filter(artist =>
                artist.bookingStatus?.toLowerCase().includes(artistBookingStatusFilter)
            );
        }

        // Filter by styles
        if (artistFilterStyles.length > 0) {
            result = result.filter(artist =>
                artistFilterStyles.every(style =>
                    artist.specialties?.includes(style)
                )
            );
        }

        // Sort
        if (artistSortOrder === 'experience') {
            result.sort((a, b) => (b.yearsExperience || 0) - (a.yearsExperience || 0));
        } else if (artistSortOrder === 'rating') {
            const getRating = (summary?: string) => {
                if (!summary) return 0;
                const match = summary.match(/^[0-9.]+/);
                return match ? parseFloat(match[0]) : 0;
            };
            result.sort((a, b) => getRating(b.ratingSummary) - getRating(a.ratingSummary));
        }

        return result;
    }, [foundArtists, artistSortOrder, artistBookingStatusFilter, artistFilterStyles]);

    const handleSubmitLocation = (e: React.FormEvent) => {
        e.preventDefault();
        onFindArtists(location, [], radius);
    };

    const handleSubmitUrl = (e: React.FormEvent) => {
        e.preventDefault();
        onFindArtistByUrlOrHandle(artistProfileQuery);
    };

    const handleArtistImageSelect = (files: FileList | null) => {
        if (files && files[0]) {
            onFindArtistByImage(files[0]);
        }
    };
    
    const handleStyleImageSelect = (imageUrl: string) => {
        if (selectedStyleImage === imageUrl) {
            setSelectedStyleImage(null); // Deselect
        } else {
            setSelectedStyleImage(imageUrl);
            setStyleQuery(''); // Clear text query when image is selected
        }
    };

    const handleSubmitStyleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (styleQuery.trim() || selectedStyleImage) {
            onFindArtistsByStyle({ prompt: styleQuery, image: selectedStyleImage ?? undefined });
        }
    };

    const handleStyleFilterToggle = (style: string) => {
        setArtistFilterStyles(
            artistFilterStyles.includes(style)
                ? artistFilterStyles.filter(s => s !== style)
                : [...artistFilterStyles, style]
        );
    };

    const activeFilterCount = (artistBookingStatusFilter !== 'all' ? 1 : 0) + artistFilterStyles.length + (artistSortOrder !== 'default' ? 1 : 0);
    
    const renderResults = () => {
        if (isFinding && !foundArtists.length) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-center">
                    <Spinner />
                    <p className="mt-4 text-gray-400">{specificArtistLoadingMessage || 'Scouting for artists...'}</p>
                </div>
            );
        }
        
        if (error) {
            return <p className="text-red-400 text-center text-lg mt-10">{error}</p>;
        }
        
        if (foundArtists.length === 0 && !error) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
                    <MapPinIcon className="w-20 h-20 text-gray-700/50 mb-4" />
                    <h3 className="text-2xl font-bold text-gray-400">Ready to Find Your Artist?</h3>
                    <p className="mt-1 max-w-md">Use the scout toolkit to search for professional tattoo artists.</p>
                </div>
            );
        }

        return (
            <>
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-2 sm:p-4 mb-6 flex items-center justify-between gap-4 animate-fade-in sticky top-0 z-10 backdrop-blur-sm">
                     <div className="relative">
                        <button 
                            onClick={() => setIsFilterOpen(prev => !prev)}
                            className="flex items-center gap-2 bg-white/10 text-amber-300 font-bold py-2.5 px-4 sm:px-6 rounded-lg transition-all duration-200 hover:bg-white/20 hover:text-amber-200 border border-white/10 hover:border-white/20"
                        >
                            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
                            <ChevronDownIcon className={`w-5 h-5 transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <ArtistFilterPanel
                            isOpen={isFilterOpen}
                            filterRef={filterRef}
                            sortOrder={artistSortOrder}
                            setSortOrder={setArtistSortOrder}
                            bookingStatus={artistBookingStatusFilter}
                            setBookingStatus={setArtistBookingStatusFilter}
                            filterStyles={artistFilterStyles}
                            onStyleToggle={handleStyleFilterToggle}
                        />
                    </div>
                    <p className="text-sm text-gray-400">{filteredAndSortedArtists.length} artist{filteredAndSortedArtists.length !== 1 && 's'} found.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                    {filteredAndSortedArtists.map((artist, index) => (
                        <ArtistCard key={artist.artistId || index} artist={artist} onSelectArtist={onSelectArtist} onOpenImagePreview={onOpenImagePreview} />
                    ))}
                </div>

                {filteredAndSortedArtists.length === 0 && (
                    <div className="text-center text-gray-500 py-16">
                        <h3 className="text-xl font-bold">No artists match your filters.</h3>
                        <p>Try adjusting your filter settings.</p>
                    </div>
                )}

                <div className="mt-10 text-center">
                    <button
                        onClick={onFindMoreArtists}
                        disabled={isFindingMore || isFinding}
                        className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-4 px-8 rounded-lg transition-colors disabled:opacity-50"
                    >
                        {isFindingMore ? 'Finding more...' : 'Find More Artists'}
                    </button>
                </div>

                {citations.length > 0 && (
                     <div className="mt-12 pt-6 border-t border-gray-700/50">
                        <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider text-center mb-4">Information Sources</h4>
                        <div className="flex flex-wrap justify-center gap-4">
                            {citations.map((citation, index) => citation.web?.uri && (
                                <a 
                                    key={index}
                                    href={citation.web.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1 rounded-full transition-colors"
                                    title={citation.web.title}
                                >
                                    {new URL(citation.web.uri).hostname}
                                </a>
                            ))}
                        </div>
                    </div>
                )}
            </>
        );
    };

    return (
        <div className="w-full max-w-7xl mx-auto h-full flex flex-col bg-gray-900/80 border-2 border-amber-500/10 shadow-2xl backdrop-blur-xl">
            <header className="flex-shrink-0 p-4 sm:p-5 flex justify-between items-center border-b border-amber-500/10 bg-black/30">
                <div className="flex items-center gap-3">
                    <MapPinIcon className="w-7 h-7 sm:w-8 sm:h-8 text-amber-400"/>
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-100">Artist Scout</h2>
                        <p className="text-gray-400">Discover tattoo artists near you or around the world.</p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 transition-colors" aria-label="Close artist finder">
                    <XIcon className="w-6 h-6 text-gray-400"/>
                </button>
            </header>

            <div className="flex-shrink-0 border-b border-amber-500/10 flex">
                <TabButton icon={MapPinIcon} label="By Location" isActive={activeTab === 'location'} onClick={() => setActiveTab('location')} />
                <TabButton icon={SparklesIcon} label="By Style" isActive={activeTab === 'style'} onClick={() => setActiveTab('style')} />
                <TabButton icon={AtSymbolIcon} label="By Profile" isActive={activeTab === 'profile'} onClick={() => setActiveTab('profile')} />
                <TabButton icon={ImageIcon} label="By Image" isActive={activeTab === 'image'} onClick={() => setActiveTab('image')} />
            </div>
            
            <div className="flex-shrink-0 bg-black/20">
                {activeTab === 'location' && (
                    <form onSubmit={handleSubmitLocation} className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                        <input
                            type="text"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="Enter city, state, or country"
                            className="w-full sm:flex-grow bg-gray-900 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            disabled={isFinding}
                        />
                         <div className="flex items-center gap-2">
                            <label htmlFor="radius-select" className="text-sm font-medium text-gray-400">Radius:</label>
                             <select
                                id="radius-select"
                                value={radius}
                                onChange={(e) => setRadius(Number(e.target.value))}
                                className="bg-gray-900 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                                disabled={isFinding}
                            >
                                <option value={10}>10 mi</option>
                                <option value={25}>25 mi</option>
                                <option value={50}>50 mi</option>
                                <option value={100}>100 mi</option>
                            </select>
                        </div>
                        <button type="submit" disabled={isFinding || !location.trim()} className="w-full sm:w-auto bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-5 rounded-lg transition-colors disabled:from-gray-600 disabled:to-gray-500">
                            {isFinding ? 'Searching...' : 'Search'}
                        </button>
                    </form>
                )}
                {activeTab === 'style' && (
                    <form onSubmit={handleSubmitStyleSearch} className="p-4 animate-fade-in space-y-3">
                        <div>
                            <label htmlFor="styleQuery" className="block text-sm font-medium text-gray-400 mb-1">
                                Describe a tattoo style or aesthetic
                            </label>
                            <textarea
                                id="styleQuery"
                                value={styleQuery}
                                onChange={(e) => {
                                    setStyleQuery(e.target.value);
                                    setSelectedStyleImage(null); // Clear image selection
                                }}
                                placeholder="e.g., delicate fine-line florals with a watercolor effect"
                                rows={2}
                                className="w-full bg-gray-900 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                                disabled={isFinding}
                            />
                        </div>
                        
                        <div className="text-center text-xs font-semibold text-gray-500">OR</div>

                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">
                                Find artists with a style similar to your saved designs
                            </label>
                            {savedDesigns.length === 0 && inspirations.length === 0 ? (
                                <p className="text-gray-500 text-center bg-gray-900/50 p-4 rounded-lg">You have no saved designs or inspirations.</p>
                            ) : (
                                <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4">
                                    {[...savedDesigns, ...inspirations].map(item => {
                                        const imageUrl = 'finalImageDataUrl' in item ? item.finalImageDataUrl : item.imageDataUrl;
                                        const isSelected = selectedStyleImage === imageUrl;
                                        return (
                                            <div
                                                key={item.id}
                                                onClick={() => handleStyleImageSelect(imageUrl)}
                                                className={`relative flex-shrink-0 w-20 h-20 rounded-md overflow-hidden cursor-pointer transition-all duration-200 ${isSelected ? 'ring-4 ring-amber-500' : 'ring-2 ring-transparent hover:ring-gray-500'}`}
                                            >
                                                <img src={imageUrl} alt="Saved design" className="w-full h-full object-cover"/>
                                                {isSelected && <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                                  <svg className="w-8 h-8 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                </div>}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={isFinding || (!styleQuery.trim() && !selectedStyleImage)}
                            className="w-full flex items-center justify-center gap-2 bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-5 rounded-lg transition-all shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/40 hover:-translate-y-px active:scale-95 disabled:from-gray-600 disabled:to-gray-500 disabled:text-gray-400 disabled:shadow-none"
                        >
                            <SparklesIcon className="w-5 h-5" />
                            {isFinding ? 'Searching...' : 'Find Matching Artists'}
                        </button>
                    </form>
                )}
                {activeTab === 'profile' && (
                    <form onSubmit={handleSubmitUrl} className="p-4 flex items-center gap-3">
                        <input
                            type="text"
                            value={artistProfileQuery}
                            onChange={(e) => setArtistProfileQuery(e.target.value)}
                            placeholder="Enter artist's Instagram URL or handle (e.g., @tattooartist)"
                            className="flex-grow bg-gray-900 border border-gray-600 text-gray-200 rounded-lg p-3 text-base focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            disabled={isFinding}
                        />
                        <button type="submit" disabled={isFinding || !artistProfileQuery.trim()} className="bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-5 rounded-lg transition-colors disabled:from-gray-600 disabled:to-gray-500">
                           {isFinding ? 'Analyzing...' : 'Analyze'}
                        </button>
                    </form>
                )}
                {activeTab === 'image' && (
                    <div className="p-4">
                        <input type="file" ref={artistImageUploaderRef} className="hidden" accept="image/*" onChange={(e) => handleArtistImageSelect(e.target.files)} />
                        <button onClick={() => artistImageUploaderRef.current?.click()} disabled={isFinding} className="w-full flex items-center justify-center gap-3 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors border border-gray-600 disabled:opacity-50">
                            <UploadIcon className="w-5 h-5" />
                            Upload Screenshot of Artist's Work
                        </button>
                    </div>
                )}
            </div>

            <main className="flex-grow p-4 sm:p-6 overflow-y-auto">
                {renderResults()}
            </main>
            
            <ImagePreviewModal
                isOpen={isImagePreviewOpen}
                onClose={onCloseImagePreview}
                imageUrl={previewImageUrl}
            />
        </div>
    );
};

export default ArtistFinder;