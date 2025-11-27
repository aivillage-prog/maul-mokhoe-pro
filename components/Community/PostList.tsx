// components/Community/PostList.tsx (초록색 베이스 적용)

"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { db } from '@/app/firebase';
import { collection, getDocs, query, orderBy, addDoc, Timestamp } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { Send, Loader2, Users } from 'lucide-react';

interface Post {
    id: string;
    authorName: string;
    content: string;
    createdAt: Date;
}

interface PostListProps {
    user: FirebaseUser;
}

// -----------------------------------------------------
// 1. 게시글 작성 폼 컴포넌트 (PostForm)
// -----------------------------------------------------
interface PostFormProps {
    user: FirebaseUser;
    onPostSubmit: () => void;
}

const PostForm: React.FC<PostFormProps> = ({ user, onPostSubmit }) => {
    const [content, setContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim() || isSubmitting) return;

        setIsSubmitting(true);

        try {
            await addDoc(collection(db, "community_posts"), {
                authorId: user.uid,
                authorName: user.displayName || user.email?.split('@')[0] || "익명 목회자",
                content: content.trim(),
                createdAt: Timestamp.now(),
            });

            setContent('');
            onPostSubmit();

        } catch (e) {
            console.error("게시글 작성 실패:", e);
            alert("글 등록에 실패했습니다. Firebase 권한을 확인해주세요.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="fixed bottom-16 left-0 w-full bg-white p-4 shadow-[0_-5px_10px_rgba(0,0,0,0.05)] z-40 border-t border-gray-100"
        >
            <div className="max-w-xl mx-auto">
                {/* 🔥 [색상/이름 변경] */}
                <h3 className="text-lg font-bold text-green-700 mb-2">글쓰기</h3>

                {/* 텍스트 입력 영역 */}
                <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={`${user.displayName || user.email}님, 목회 경험을 나눠주세요...`}
                    rows={3}
                    // 🔥 [색상 변경] focus:ring-purple-500 -> focus:ring-green-500
                    className="w-full p-3 border border-gray-200 rounded-lg focus:ring-green-500 focus:border-green-500 text-sm resize-none"
                    disabled={isSubmitting}
                />

                {/* 등록 버튼 */}
                <div className="flex justify-end mt-4">
                    <button
                        type="submit"
                        disabled={isSubmitting || !content.trim()}
                        // 🔥 [색상 변경] bg-purple-600 -> bg-green-600, hover:bg-purple-700 -> hover:bg-green-700
                        className="flex items-center gap-1 bg-green-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-green-700 disabled:bg-gray-400 transition-colors"
                    >
                        {isSubmitting ? <Loader2 className="animate-spin h-5 w-5" /> : <Send size={18} />}
                        {isSubmitting ? "등록 중..." : "등록하기"}
                    </button>
                </div>
            </div>
        </form>
    );
};


// -----------------------------------------------------
// 2. 게시글 목록 컴포넌트 (PostList - 메인)
// -----------------------------------------------------

export const PostList: React.FC<PostListProps> = ({ user }) => {
    const [posts, setPosts] = useState<Post[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchPosts = useCallback(async () => {
        setIsLoading(true);
        try {
            const q = query(collection(db, 'community_posts'), orderBy('createdAt', 'desc'));
            const querySnapshot = await getDocs(q);

            const fetchedPosts: Post[] = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data() as Omit<Post, 'id' | 'createdAt'>,
                createdAt: doc.data().createdAt.toDate(),
            }));

            setPosts(fetchedPosts);
        } catch (e) {
            console.error("게시글 목록 로드 실패:", e);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);


    return (
        <div className="flex flex-col h-full bg-gray-50">
            <div className="p-4 flex-1 overflow-y-auto pb-[180px]">
                {/* 🔥 [색상/이름 변경] 마을 광장 */}
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-green-700">
                    <Users size={24} /> 마을 광장
                </h2>

                {isLoading && (
                    <div className="text-center py-20 text-gray-400">
                        <Loader2 className="animate-spin mb-4 h-6 w-6" />
                        <p>게시글을 불러오고 있습니다...</p>
                    </div>
                )}

                {/* 게시글 목록 */}
                <div className="space-y-4">
                    {!isLoading && posts.map((post) => (
                        // 🔥 [색상 변경] border-purple-50/50 -> border-green-50/50
                        <div key={post.id} className="bg-white p-5 rounded-xl shadow-md border border-green-50/50">
                            <div className="flex justify-between items-center text-xs text-gray-500 mb-3">
                                {/* 🔥 [색상 변경] text-purple-700 -> text-green-700 */}
                                <span className="font-semibold text-green-700">
                                    {post.authorName}
                                </span>
                                <span>
                                    {new Date(post.createdAt).toLocaleDateString('ko-KR')}
                                </span>
                            </div>

                            <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">
                                {post.content}
                            </p>
                        </div>
                    ))}

                    {!isLoading && posts.length === 0 && (
                        <div className="text-center py-20 text-gray-400">
                            <Users size={40} className="mx-auto mb-3" />
                            <p>첫 번째 게시글을 작성해 보세요!</p>
                        </div>
                    )}
                </div>
            </div>

            {/* 글쓰기 폼 영역 */}
            <PostForm user={user} onPostSubmit={fetchPosts} />
        </div>
    );
};