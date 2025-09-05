/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback } from 'react';
import { marked } from "https://esm.sh/marked@4.0.12";
import { runAdminAgent } from '../../services/geminiService';
import Spinner from '../Spinner';
import { SparklesIcon, CheckCircleIcon, ClockIcon } from '../icons/index';
import { AgentThought, AgentPlanStep } from '../../types';

const AdminAssistantTab: React.FC = () => {
    const [thoughts, setThoughts] = useState<AgentThought[]>([]);
    const [plan, setPlan] = useState<AgentPlanStep[]>([]);
    const [finalReport, setFinalReport] = useState<string>('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const getInsights = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        setThoughts([]);
        setPlan([]);
        setFinalReport('');
        
        try {
            const finalReportText = await runAdminAgent((thought) => {
                if(thought.type === 'plan') {
                    setPlan(JSON.parse(thought.content));
                } else {
                    setThoughts(prev => [...prev, thought]);
                }
            });
            const htmlContent = await marked.parse(finalReportText);
            setFinalReport(htmlContent);

        } catch (err) {
            const message = err instanceof Error ? err.message : "An unknown error occurred.";
            setError(`Failed to get insights from AI Assistant: ${message}`);
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        getInsights();
    }, [getInsights]);
    
    const getAgentIcon = (agentName: string) => {
        if(agentName.includes("Astra")) return "🤖";
        if(agentName.includes("User")) return "👤";
        if(agentName.includes("Inquiry")) return "✉️";
        if(agentName.includes("Reporting")) return "📝";
        return "⚙️";
    }

    const renderContent = () => {
        if (isLoading && thoughts.length === 0) {
            return (
                <div className="flex flex-col items-center justify-center text-center p-16">
                    <Spinner />
                    <p className="mt-4 text-gray-400">Astra is waking up and analyzing platform data...</p>
                </div>
            );
        }

        if (error) {
            return <p className="text-red-400 text-center">{error}</p>;
        }

        return (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-4">
                    <h3 className="text-lg font-semibold text-gray-300">Agent Thought Process</h3>
                    <div className="bg-black/20 p-4 rounded-lg max-h-96 overflow-y-auto space-y-3">
                        {thoughts.map((thought) => (
                             <div key={thought.timestamp} className="text-xs font-mono">
                                 <div className="flex items-center gap-2">
                                     <span title={thought.agentName}>{getAgentIcon(thought.agentName)}</span>
                                     <span className="font-bold text-cyan-400">{thought.agentName}:</span>
                                 </div>
                                 <p className={`pl-6 ${thought.type === 'error' ? 'text-red-400' : 'text-gray-400'}`}>{thought.content}</p>
                            </div>
                        ))}
                        {isLoading && <p className="text-xs font-mono text-yellow-400 animate-pulse">Thinking...</p>}
                    </div>
                </div>
                <div className="lg:col-span-2">
                    <h3 className="text-lg font-semibold text-gray-300 mb-4">Final Report & Action Items</h3>
                    {finalReport ? (
                         <div 
                            className="prose prose-invert prose-headings:text-amber-400 prose-headings:font-bold prose-a:text-indigo-400 hover:prose-a:text-indigo-300 prose-strong:text-gray-100 max-w-none"
                            dangerouslySetInnerHTML={{ __html: finalReport }}
                        />
                    ) : (
                        <p className="text-gray-500">Awaiting final report from Astra...</p>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="animate-fade-in space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-2xl font-bold text-amber-400 flex items-center gap-2">
                        <SparklesIcon className="w-6 h-6" />
                        Astra - Admin Agent
                    </h2>
                    <p className="text-gray-400">Your AI-powered platform overview and to-do list.</p>
                </div>
                <button
                    onClick={getInsights}
                    disabled={isLoading}
                    className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                >
                    {isLoading ? 'Analyzing...' : 'Re-Analyze Platform'}
                </button>
            </div>
            
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                {renderContent()}
            </div>
        </div>
    );
};

export default AdminAssistantTab;