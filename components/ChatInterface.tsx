// components/ChatInterface.tsx 파일 전체를 교체합니다.

"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Loader2, User, Bot, Plus, X, MessageCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { User as FirebaseUser } from 'firebase/auth';
import { db } from '@/app/firebase';
import { doc, getDoc, setDoc, collection, query, orderBy, getDocs } from 'firebase/firestore';

interface Message {
    role: 'user' | 'assistant' | 'model';
    content: string;
}

interface ChatInterfaceProps {
    user: FirebaseUser | null;
    sessionId: string | null;
    startNewChat: (sessionId?: string) => void;
    isSidebarOpen: boolean;
    setIsSidebarOpen: (isOpen: boolean) => void;
}

export default function ChatInterface({ user, sessionId, startNewChat, isSidebarOpen, setIsSidebarOpen }: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const [sessions, setSessions] = useState<any[]>([]);

    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // 1. 🟢 [세션 목록 불러오기] 함수 (useCallback으로 안정화)
    const loadSessions = useCallback(async () => {
        if (!user) return;
        try {
            const sessionsColRef = collection(db, 'chats', user.uid, 'sessions');
            const q = query(sessionsColRef, orderBy('updatedAt', 'desc'));
            const querySnapshot = await getDocs(q);

            const loadedSessions = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setSessions(loadedSessions);
        } catch (e) {
            console.error("Error loading sessions:", e);
        }
    }, [user]);

    // 2. 🟢 [세션 저장/업데이트] 함수 (useCallback으로 안정화)
    const saveSession = useCallback(async (currentMessages: Message[], currentSessionId: string) => {
        if (!user || !currentSessionId || currentMessages.length === 0) return;

        const sessionDocRef = doc(db, 'chats', user.uid, 'sessions', currentSessionId);

        const title = currentMessages[0]?.content.substring(0, 30) || "새 대화";

        await setDoc(sessionDocRef, {
            title: title,
            messages: currentMessages,
            updatedAt: new Date(),
        }, { merge: true });

        loadSessions();
    }, [user, loadSessions]);


    // 3. 🟢 [기록 불러오기/목록 로드] 최초 실행 및 세션ID 변경 시
    useEffect(() => {
        if (!user || !sessionId) {
            setMessages([]);
            setSessions([]);
            return;
        }

        const loadMessages = async () => {
            setIsLoading(true);
            const sessionDocRef = doc(db, 'chats', user.uid, 'sessions', sessionId);

            try {
                const docSnap = await getDoc(sessionDocRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setMessages(data.messages || []);
                } else {
                    setMessages([]);
                }
            } catch (e) {
                console.error("Error loading chat history:", e);
            } finally {
                setIsLoading(false);
            }
        };

        loadMessages();
        loadSessions();
    }, [user, sessionId, loadSessions]);

    // 4. 🟢 [기록 저장/스크롤] 메시지 목록이 바뀔 때
    useEffect(() => {
        scrollToBottom();
        const handler = setTimeout(() => {
            if (user && sessionId && messages.length > 0) {
                saveSession(messages, sessionId);
            }
        }, 500);

        return () => clearTimeout(handler);
    }, [messages, user, sessionId, saveSession]);


    // 5. 🟢 [메시지 전송 로직]
    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading || !user || !sessionId) return;

        const userMessage = input.trim();
        setInput('');
        const newMessage: Message = { role: 'user', content: userMessage };
        const newMessages = [...messages, newMessage];
        setMessages(newMessages);

        setIsLoading(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMessage, history: newMessages }),
            });

            const data = await response.json();

            if (!response.ok) throw new Error(data.error || 'Failed to send');

            setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
        } catch (error) {
            console.error('Chat Error:', error);
            setMessages(prev => [...prev, { role: 'assistant', content: "죄송합니다. 오류가 발생했습니다." }]);
        } finally {
            setIsLoading(false);
        }
    };

    // 사이드바에서 세션을 로드하는 함수
    const handleLoadSession = (id: string) => {
        startNewChat(id);
        setIsSidebarOpen(false);
    };


    return (
        <div className="flex flex-col h-full bg-green-50/30">

            {/* 🟢 사이드바 영역 (세션 목록) */}
            <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transform transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-lg font-bold text-green-700">대화 목록</h2>
                    <button onClick={() => setIsSidebarOpen(false)} className="p-1 text-gray-500 hover:text-gray-700">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-4 space-y-2 overflow-y-auto h-[calc(100vh-120px)]">
                    {/* 새 채팅 시작 버튼 */}
                    <button onClick={() => startNewChat()} className="w-full flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-lg font-medium hover:bg-green-100 transition-colors shadow-sm">
                        <Plus size={18} /> 새 채팅 시작
                    </button>

                    <div className="pt-2 border-t border-dashed mt-2">
                        {sessions.length === 0 && user && (
                            <p className="text-xs text-gray-400 mt-4 text-center">대화 기록이 없습니다. 새로운 채팅을 시작하세요.</p>
                        )}

                        {sessions.map((session: any) => (
                            <div
                                key={session.id}
                                onClick={() => handleLoadSession(session.id)}
                                className={`p-3 rounded-lg text-sm truncate cursor-pointer transition-colors ${session.id === sessionId ? 'bg-green-100/50 font-bold text-green-800' : 'hover:bg-gray-100'}`}
                                title={session.title}
                            >
                                {session.title}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* 1. 채팅 메시지 영역 */}
            <div className="flex-1 overflow-y-auto p-4 pb-36 space-y-6">
                {messages.length === 0 && !isLoading && (
                    <div className="text-center text-gray-400 mt-20">
                        <Bot size={48} className="mx-auto mb-4 text-green-600" />

                        <p className="text-gray-500 font-medium">
                            {user
                                ? "안녕하세요, 저는 교회와 마음 AI 멘토입니다!"
                                : "⚠️ 기록 저장을 위해 먼저 Google 로그인을 해주세요."
                            }
                        </p>
                        <p className="text-sm text-gray-400">구체적으로 질문할수록 좋습니다! 예시: 농어촌 30명 교회인데 예산 없이 할 수 있는 노인 섬김 사례를 알려줘!</p>
                    </div>
                )}

                {messages.map((msg, index) => (
                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex items-start gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm ${msg.role === 'user' ? 'bg-green-600 text-white' : 'bg-white text-green-600 border border-green-100'}`}>
                                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                            </div>
                            <div className={`p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${msg.role === 'user'
                                    ? 'bg-green-600 text-white rounded-tr-none'
                                    : 'bg-white text-gray-800 border border-green-100 rounded-tl-none'
                                }`}>
                                <ReactMarkdown>{msg.content}</ReactMarkdown>
                            </div>
                        </div>
                    </div>
                ))}

                {isLoading && (
                    <div className="flex justify-start">
                        <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-green-100 flex items-center gap-2 shadow-sm">
                            <Loader2 className="animate-spin text-green-600" size={16} />
                            <span className="text-xs text-gray-500">답변 작성 중...</span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* 2. 입력창 영역 */}
            <form
                onSubmit={handleSend}
                className="fixed bottom-16 left-0 w-full bg-white/80 backdrop-blur-md border-t border-green-100 p-3 flex items-center gap-2 z-10 safe-area-bottom"
            >
                <div className="flex w-full max-w-md mx-auto gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={user ? "질문을 입력하세요..." : "로그인 후 질문이 가능합니다."}
                        className="flex-1 bg-white border border-green-100 rounded-full px-5 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none shadow-sm placeholder-gray-400"
                        disabled={isLoading || !user}
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim() || !user}
                        className="bg-green-600 text-white p-3 rounded-full hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </form>
        </div>
    );
}