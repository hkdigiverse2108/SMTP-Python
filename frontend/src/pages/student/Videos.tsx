import React, { useEffect, useState } from 'react';
import { getList } from '@/api/common';
import { PageHeader } from '@/components/common/PageHeader';
import { Loader } from '@/components/common/Loader';
import { Link } from 'react-router-dom';
import { Play, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/common/Badge';

interface VideoLecture {
  id: string;
  title: string;
  youtubeUrl: string;
  description?: string;
  watchedSeconds: number;
  isCompleted: boolean;
}

export function StudentVideos() {
  const [videos, setVideos] = useState<VideoLecture[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getList('/videos/student')
      .then(res => setVideos(res.data.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Learning Video Lectures"
        subtitle="Watch online lessons prepared by platform teachers to prepare for your competitive assessments"
      />

      {loading ? (
        <Loader />
      ) : videos.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((vid) => (
            <div
              key={vid.id}
              className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="aspect-video bg-slate-900 flex items-center justify-center relative">
                <Play className="h-12 w-12 text-white/80" />
                {vid.isCompleted && (
                  <div className="absolute top-2 right-2 bg-emerald-50 text-emerald-700 p-1.5 rounded-full border border-emerald-250">
                    <CheckCircle className="h-4 w-4" />
                  </div>
                )}
              </div>
              <div className="p-5 flex-grow flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 mb-2 line-clamp-1">{vid.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-4">{vid.description || 'No description provided.'}</p>
                </div>
                <div className="flex items-center justify-between border-t border-slate-50 pt-4">
                  <span className="text-[10px] font-bold text-slate-400">
                    {vid.isCompleted ? 'Completed' : 'Not started'}
                  </span>
                  <Link
                    to={`/student/videos/${vid.id}`}
                    className="inline-flex items-center text-xs font-bold text-primary hover:text-primary-mid"
                  >
                    Watch Lesson <Play className="h-3 w-3 ml-1 fill-primary" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-100 shadow-xs">
          <p className="text-slate-500">No video lectures uploaded yet.</p>
        </div>
      )}
    </div>
  );
}
