import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getById, create } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { Loader } from '@/components/common/Loader';
import { Modal } from '@/components/common/Modal';
import { ArrowLeft, Play, Award, CheckCircle } from 'lucide-react';
import { toast, Toaster } from 'sonner';

interface VideoDetails {
  id: string;
  title: string;
  youtubeUrl: string;
  description?: string;
  checkpoints: {
    timeInSeconds: number;
    questions: {
      questionText: string;
      options: string[];
      correctOption: string;
    }[];
  }[];
  watchedSeconds: number;
  isCompleted: boolean;
}

export function StudentWatchVideo() {
  const { id } = useParams<{ id: string }>();
  const [video, setVideo] = useState<VideoDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [playTime, setPlayTime] = useState(0);
  
  // Quiz states
  const [quizOpen, setQuizOpen] = useState(false);
  const [activeCpIdx, setActiveCpIdx] = useState<number | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [checkedCheckpoints, setCheckedCheckpoints] = useState<number[]>([]);

  useEffect(() => {
    if (id) {
      getById('/videos', id)
        .then((res) => {
          setVideo(res.data.data);
          setPlayTime(res.data.data.watchedSeconds || 0);
        })
        .catch((err) => console.error(err))
        .finally(() => setLoading(false));
    }
  }, [id]);

  // Simulate video playback progress
  useEffect(() => {
    if (!video || video.isCompleted) return;
    
    const interval = setInterval(() => {
      setPlayTime(prev => {
        const nextTime = prev + 5;
        
        // Save progress to API
        create(`/videos/${video.id}/progress`, {
          watchedSeconds: nextTime,
          isCompleted: nextTime >= 300 // complete after 5 mins simulated
        }).catch(err => console.error(err));

        // Check if we hit any checkpoint
        video.checkpoints.forEach((cp, idx) => {
          if (Math.abs(nextTime - cp.timeInSeconds) <= 5 && !checkedCheckpoints.includes(idx)) {
            // Trigger Quiz
            setActiveCpIdx(idx);
            setSelectedAnswers({});
            setQuizOpen(true);
            setCheckedCheckpoints(c => [...c, idx]);
            clearInterval(interval);
          }
        });

        return nextTime;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [video, checkedCheckpoints]);

  const handleQuizSubmit = async () => {
    if (activeCpIdx === null || !video) return;
    
    const cp = video.checkpoints[activeCpIdx];
    const formattedAnswers = Object.entries(selectedAnswers).map(([qIdx, ans]) => ({
      questionIndex: Number(qIdx),
      selectedOption: ans
    }));

    try {
      const res = await create(`/videos/${video.id}/checkpoint`, {
        checkpointIndex: activeCpIdx,
        answers: formattedAnswers
      });

      const { passed, correctCount, totalQuestions } = res.data.data;
      if (passed) {
        toast.success(`Quiz passed! ${correctCount}/${totalQuestions} correct.`);
        setQuizOpen(false);
      } else {
        toast.error(`Quiz failed. Please try again.`);
      }
    } catch (e) {
      toast.error('Failed to submit quiz');
    }
  };

  if (loading) return <Loader />;
  if (!video) return <div>Video not found.</div>;

  return (
    <div className="space-y-6 text-left">
      <Toaster position="top-right" richColors />
      <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 mb-2">
        <Link to="/student/videos" className="hover:text-primary transition flex items-center">
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to Lectures
        </Link>
      </div>

      <PageHeader title={video.title} subtitle={video.description} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Player */}
        <div className="lg:col-span-2 space-y-4">
          <div className="aspect-video bg-black rounded-2xl overflow-hidden shadow-xs border relative flex items-center justify-center">
            {/* Real Youtube Video Iframe */}
            {video.youtubeUrl.includes('youtube.com') || video.youtubeUrl.includes('youtu.be') ? (
              <iframe
                title={video.title}
                src={video.youtubeUrl.replace('watch?v=', 'embed/')}
                className="w-full h-full"
                allowFullScreen
              />
            ) : (
              <div className="text-white text-center">
                <Play className="h-16 w-16 mx-auto mb-2 text-white/50 animate-pulse" />
                <p className="text-sm font-semibold">Playing simulated media: {playTime} seconds</p>
              </div>
            )}
          </div>
          
          {/* Simulated progress tracker */}
          <div className="bg-white p-4 rounded-xl border border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Progress: {Math.floor(playTime / 60)}m {Math.floor(playTime % 60)}s</span>
            <div className="flex items-center space-x-1.5">
              {video.checkpoints.map((cp, idx) => (
                <div
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                    checkedCheckpoints.includes(idx)
                      ? 'bg-emerald-500 border-emerald-600 text-white'
                      : 'bg-slate-100 border-slate-300'
                  }`}
                  title={`Checkpoint at ${cp.timeInSeconds}s`}
                >
                  <Award className="h-2 w-2" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Video Lesson Description Sidebar */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs h-fit space-y-4">
          <h3 className="font-bold text-slate-900 text-base">Lesson Outline</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{video.description || 'Watch the lecture to unlock quizzes and complete the course material.'}</p>
          <div className="border-t border-slate-100 pt-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Checkpoints list</h4>
            <div className="space-y-2">
              {video.checkpoints.map((cp, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs font-semibold text-slate-700 py-1">
                  <span>Quiz Checkpoint {idx + 1}</span>
                  <span className="bg-slate-100 px-2 py-0.5 rounded-full">{cp.timeInSeconds} sec</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Checkpoint Quiz Modal */}
      <Modal isOpen={quizOpen} onClose={() => {}} title="Concept Checkpoint Quiz">
        {activeCpIdx !== null && (
          <div className="space-y-6">
            <p className="text-sm text-slate-500">The video is paused. Correctly answer the following questions to continue watching.</p>
            
            {video.checkpoints[activeCpIdx].questions.map((q, qIdx) => (
              <div key={qIdx} className="space-y-3">
                <p className="text-sm font-bold text-slate-800">{qIdx + 1}. {q.questionText}</p>
                <div className="grid grid-cols-2 gap-3">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = selectedAnswers[qIdx] === opt;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setSelectedAnswers(prev => ({ ...prev, [qIdx]: opt }))}
                        className={`px-4 py-2 text-xs font-bold text-left rounded-lg border transition ${
                          isSelected
                            ? 'border-primary bg-primary-light text-primary'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="flex justify-end border-t border-slate-100 pt-4 mt-6">
              <button
                type="button"
                onClick={handleQuizSubmit}
                className="px-6 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-mid transition"
              >
                Submit Answers
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
