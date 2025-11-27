// app/page.tsx 파일 전체 (순서/이름/색상 변경 및 Firebase Auth/Session 복구)

"use client";

import { useState, useEffect, useCallback } from 'react';
import ChatInterface from '@/components/ChatInterface';
import { PostList } from '@/components/Community/PostList';
// 🔥 [변경] 아이콘 임포트 순서 및 이름 변경에 맞춰 업데이트
import { MessageCircle, Users, Newspaper, BookOpen, ExternalLink, Loader2, ChevronDown, ChevronUp, Plus, Trash2, Menu } from 'lucide-react';
import { auth } from './firebase';
import { signInWithPopup, GoogleAuthProvider, User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';

const generateSessionId = () => Date.now().toString() + Math.random().toString(36).substring(2, 6);

export default function Home() {
  // 🔥 [변경] 초기 탭을 'chat'으로, 탭 식별자는 그대로 둠
  const [activeTab, setActiveTab] = useState('chat');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // 데이터 상태 관리
  const [newsList, setNewsList] = useState<any[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [manualList, setManualList] = useState<any[]>([]);
  const [manualLoading, setManualLoading] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Record<number, boolean>>({});

  const toggleManual = (index: number) => {
    setExpandedItems(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const BASE_API_URL = "https://script.google.com/macros/s/AKfycbzKhDz--3E4Etheg3XLAzK8AZkOs1pIHJHMo2n2DtmA2B79E_0XeCRVz-ETGjIJBTAo/exec";


  // [Auth 로직] 사용자 로그인 상태 확인 및 세션 ID 설정
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser && !currentSessionId) {
        setCurrentSessionId(generateSessionId());
      }
      if (!currentUser) {
        setCurrentSessionId(null);
      }
    });
    return () => unsubscribe();
  }, [currentSessionId]);

  const startNewChat = (sessionId?: string) => {
    const newId = sessionId || generateSessionId();
    setCurrentSessionId(newId);
    setIsSidebarOpen(false);
  };

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("로그인 실패:", error);
    }
  };

  // [데이터 로직] 뉴스 가져오기
  useEffect(() => {
    // 🔥 [수정] 탭 이름이 'news'일 때 로드
    if (activeTab === 'news' && newsList.length === 0) {
      setNewsLoading(true);
      fetch(`${BASE_API_URL}?type=news`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            const sorted = data.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
            setNewsList(sorted);
          }
          setNewsLoading(false);
        })
        .catch(err => { console.error(err); setNewsLoading(false); });
    }
    // 🔥 [수정] 탭 이름이 'manual'일 때 로드
  }, [activeTab]);

  // [데이터 로직] 매뉴얼 가져오기
  useEffect(() => {
    if (activeTab === 'manual' && manualList.length === 0) {
      setManualLoading(true);
      fetch(`${BASE_API_URL}?type=manual`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setManualList(data);
          setManualLoading(false);
        })
        .catch(err => { console.error(err); setManualLoading(false); });
    }
  }, [activeTab]);

  return (
    <div className="flex flex-col h-screen relative text-gray-800 bg-white">

      {/* 🖼️ 배경 이미지 및 로고 헤더 */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
        <img src="/bg.jpg" alt="배경" className="w-full h-full object-cover" />
      </div>
      <header className="relative z-10 bg-white/90 backdrop-blur-sm border-b border-green-100 h-14 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2 px-4">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 rounded-full text-green-700 hover:bg-green-50 transition-colors"
            title="대화 목록 열기"
          >
            <Menu size={20} />
          </button>
          <img src="/logo.png" alt="마을목회 로고" className="h-8 w-auto object-contain" />
        </div>

        {/* 로그인 상태 표시 및 버튼 */}
        <div className="flex items-center gap-2 px-4">
          {!user ? (
            <button
              onClick={handleLogin}
              className="bg-green-600 text-white text-sm px-3 py-1 rounded-full hover:bg-green-700 transition-colors shadow-md"
            >
              Google 로그인
            </button>
          ) : (
            <div className="text-sm text-gray-600 flex items-center gap-2">
              <span className="font-medium text-green-700 hidden sm:block">{user.displayName || user.email}님</span>
              <button
                onClick={() => auth.signOut()}
                className="text-xs text-gray-500 hover:text-red-500 transition-colors bg-gray-50 p-1 rounded-md"
              >
                로그아웃
              </button>
            </div>
          )}
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 overflow-y-auto pb-20 relative z-10">

        {/* [1] AI 멘토 탭 */}
        {activeTab === 'chat' && (
          <div className="h-full">
            <ChatInterface
              user={user}
              sessionId={currentSessionId}
              startNewChat={startNewChat}
              isSidebarOpen={isSidebarOpen}
              setIsSidebarOpen={setIsSidebarOpen}
            />
          </div>
        )}

        {/* 🔥 [순서 변경] [2] 커뮤니티 탭 */}
        {activeTab === 'community' && (
          <div className="h-full">
            {user ? (
              // 🔥 [색상 변경] Community 컴포넌트에는 user를 넘겨주므로, 색상 변경은 그 안에서 처리
              <PostList user={user} />
            ) : (
              <div className="p-6 text-center text-gray-400 pt-32">
                <div className="bg-white p-8 rounded-xl shadow-lg border border-green-100">
                  <Users size={64} className="mx-auto mb-4 text-green-200" />
                  <p className="text-xl font-bold text-green-800 mb-4">로그인이 필요합니다</p>
                  <p className="text-sm text-gray-600 mb-6">마을 광장 글쓰기 및 기록 저장을 위해 구글 로그인이 필요합니다.</p>
                  <button
                    onClick={handleLogin}
                    className="w-full bg-green-600 text-white text-base px-4 py-2 rounded-xl hover:bg-green-700 transition-colors shadow-md"
                  >
                    Google 계정으로 로그인하기
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 🔥 [순서 변경] [3] 뉴스/사례 */}
        {activeTab === 'news' && (
          <div className="p-4 min-h-full">
            {/* 🔥 [이름 변경] 마을 뉴스 */}
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 pl-2 text-green-800">
              <Newspaper className="text-green-700" /> 마을 뉴스
            </h2>
            {newsLoading && <div className="text-center py-20 text-gray-400"><Loader2 className="animate-spin inline mb-2" /> 소식 가져오는 중...</div>}

            <div className="space-y-4">
              {!newsLoading && newsList.map((item, index) => (
                <div key={index} onClick={() => window.open(item.link, '_blank')} className="bg-white/80 backdrop-blur-sm p-5 rounded-2xl shadow-sm hover:shadow-md cursor-pointer border border-green-100 group transition-all">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-bold text-green-700 bg-green-100/50 px-2 py-1 rounded-lg">{item.source || "Google News"}</span>
                    <span className="text-xs text-gray-400">{item.date}</span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-800 mb-3 leading-tight group-hover:text-green-700 transition-colors">{item.title}</h3>
                  <div className="bg-white p-3 rounded-xl border border-green-50 flex items-center gap-2 overflow-hidden">
                    <ExternalLink size={14} className="text-gray-400 flex-shrink-0" />
                    <p className="text-xs text-gray-500 truncate font-mono">{item.link}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 🔥 [순서 변경] [4] 매뉴얼 */}
        {activeTab === 'manual' && (
          <div className="p-4 min-h-full">
            {/* 🔥 [이름 변경] 자료실 */}
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 pl-2 text-green-800">
              <BookOpen className="text-green-700" /> 자료실
            </h2>
            {manualLoading && <div className="text-center py-20 text-gray-400"><Loader2 className="animate-spin inline mb-2" /> 매뉴얼 펼치는 중...</div>}

            <div className="space-y-4">
              {!manualLoading && manualList.map((item, index) => {
                const isExpanded = expandedItems[index];
                return (
                  <div key={index} className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-green-100 overflow-hidden transition-all duration-300">
                    <div className="bg-green-50/50 px-5 py-4 border-b border-green-100 flex justify-between items-center">
                      <span className="text-sm font-bold text-green-800">{item.category}</span>
                      <BookOpen size={16} className="text-green-600 opacity-60" />
                    </div>

                    <div className="p-5">
                      <h3 className="text-lg font-bold text-gray-800 mb-2">{item.title}</h3>
                      <p className="text-sm text-gray-600 mb-4 leading-relaxed">{item.summary}</p>

                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-dashed border-gray-200 animate-in fade-in slide-in-from-top-2 duration-200">
                          <div className="text-gray-700 leading-relaxed whitespace-pre-wrap text-sm">
                            {item.content}
                          </div>
                          <div className="mt-4 text-xs text-gray-400 text-right">
                            출처: {item.source}
                          </div>
                        </div>
                      )}

                      <button
                        onClick={() => toggleManual(index)}
                        className="w-full mt-2 flex items-center justify-center gap-1 py-2 text-green-700 hover:bg-green-50 rounded-xl transition-colors text-sm font-bold"
                      >
                        {isExpanded ? <>접기 <ChevronUp size={16} /></> : <>자세히 보기 <ChevronDown size={16} /></>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* 하단 내비게이션 */}
      <nav className="fixed bottom-0 w-full bg-white/95 backdrop-blur-lg border-t border-green-100 safe-area-bottom shadow-[0_-5px_20px_rgba(0,0,0,0.03)] z-50">
        <div className="flex justify-around items-center h-16 max-w-md mx-auto">
          {/* 🔥 [순서 변경 및 이름 변경] */}
          {['chat', 'community', 'news', 'manual'].map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-all duration-200
                ${activeTab === tab
                ? 'text-green-800 font-bold scale-105'
                : 'text-gray-400 hover:text-green-700'
              }`}
            >
              {tab === 'chat' && <MessageCircle size={24} strokeWidth={activeTab === 'chat' ? 2.8 : 2} />}
              {tab === 'community' && <Users size={24} strokeWidth={activeTab === 'community' ? 2.8 : 2} />}
              {tab === 'news' && <Newspaper size={24} strokeWidth={activeTab === 'news' ? 2.8 : 2} />}
              {tab === 'manual' && <BookOpen size={24} strokeWidth={activeTab === 'manual' ? 2.8 : 2} />}
              <span className="text-[10px] uppercase font-medium">
                {tab === 'chat' ? 'AI멘토' : tab === 'community' ? '마을 광장' : tab === 'news' ? '마을 뉴스' : '자료실'}
              </span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}