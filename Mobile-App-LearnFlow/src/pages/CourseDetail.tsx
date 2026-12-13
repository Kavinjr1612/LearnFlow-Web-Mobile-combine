import { useState, useEffect, useRef, memo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { BookOpen, Clock, User as UserIcon, CheckCircle2, Circle, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { getAvatarColor } from '@/lib/avatarColors';
import { initializeCourseProgress, getCourseProgress, updateLessonProgress, updateVideoProgress } from '@/lib/progressManager';
import { createNotification } from '@/lib/notificationManager';
import { getCourseById, enrollInCourse, isEnrolledInCourse, getCourseEnrollmentCount } from '@/lib/courseManager';
import { Lesson, getCourseLessons } from '@/lib/lessonManager';
import { Course } from '@/lib/courseManager';
import { useSwipeGesture } from '@/hooks/useSwipeGesture';
import { triggerHaptic } from '@/lib/haptics';
import { supabase } from '@/integrations/supabase/client';

interface Comment {
  id: string;
  userId: string;
  userName: string;
  message: string;
  createdAt: string;
}

function getEmbedVideoUrl(rawUrl: string): { type: 'iframe' | 'video'; src: string } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        const videoId = parsed.searchParams.get('v');
        if (videoId) return { type: 'iframe', src: `https://www.youtube.com/embed/${videoId}` };
      }
      if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
        const videoId = parsed.pathname.split('/')[2];
        if (videoId) return { type: 'iframe', src: `https://www.youtube.com/embed/${videoId}` };
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.slice(1).split('/')[0];
      if (videoId) return { type: 'iframe', src: `https://www.youtube.com/embed/${videoId}` };
    }

    if (host === 'vimeo.com') {
      const videoId = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (videoId && /^\d+$/.test(videoId)) {
        return { type: 'iframe', src: `https://player.vimeo.com/video/${videoId}` };
      }
    }

    if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
      return { type: 'iframe', src: trimmed };
    }
  } catch {
    // Fall back to direct <video> source below
  }

  return { type: 'video', src: trimmed };
}

// Memoized video player component with optimizations
const VideoPlayer = memo(function VideoPlayer({
  storagePath,
  videoUrl: externalUrl,
  title,
}: {
  storagePath?: string;
  videoUrl?: string;
  title: string;
}) {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [embedType, setEmbedType] = useState<'iframe' | 'video'>('video');
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setError('');
    setResolvedUrl('');

    if (storagePath) {
      setIsLoading(true);
      try {
        const { data } = supabase.storage
          .from('lesson-videos')
          .getPublicUrl(storagePath);

        if (data?.publicUrl) {
          setEmbedType('video');
          setResolvedUrl(data.publicUrl);
        } else {
          setError('Video URL not available');
        }
      } catch {
        setError('Failed to load video');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (externalUrl) {
      const parsed = getEmbedVideoUrl(externalUrl);
      if (parsed) {
        setEmbedType(parsed.type);
        setResolvedUrl(parsed.src);
      } else {
        setError('Invalid video URL');
      }
      setIsLoading(false);
    } else {
      setIsLoading(false);
    }
  }, [storagePath, externalUrl]);

  // Preload video metadata for faster start
  useEffect(() => {
    if (embedType === 'video' && videoRef.current && resolvedUrl) {
      videoRef.current.preload = 'metadata';
    }
  }, [embedType, resolvedUrl]);

  if (error) {
    return (
      <div className="aspect-video bg-muted flex items-center justify-center">
        <p className="text-destructive text-sm">{error}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="aspect-video bg-muted flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading video...</p>
      </div>
    );
  }

  if (embedType === 'iframe') {
    return (
      <div className="aspect-video bg-black overflow-hidden">
        <iframe
          src={resolvedUrl}
          title={title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="aspect-video bg-black overflow-hidden">
      <video
        ref={videoRef}
        src={resolvedUrl}
        controls
        className="w-full h-full"
        controlsList="nodownload"
        playsInline
        preload="metadata"
      />
    </div>
  );
});

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentLesson, setCurrentLesson] = useState(0);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [lessonProgress, setLessonProgress] = useState<{ [key: string]: boolean }>({});
  const [enrollmentCount, setEnrollmentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const sessionStartRef = useRef<number>(Date.now());
  const lastLessonRef = useRef<number>(currentLesson);

  // Memoize navigation handlers
  const goToNextLesson = useCallback(() => {
    if (currentLesson < lessons.length - 1) {
      setCurrentLesson(prev => prev + 1);
      triggerHaptic('light');
    }
  }, [currentLesson, lessons.length]);

  const goToPreviousLesson = useCallback(() => {
    if (currentLesson > 0) {
      setCurrentLesson(prev => prev - 1);
      triggerHaptic('light');
    }
  }, [currentLesson]);

  const swipeHandlers = useSwipeGesture({
    onSwipeLeft: goToNextLesson,
    onSwipeRight: goToPreviousLesson,
  });

  // Track session time for accurate progress
  useEffect(() => {
    if (!user || !course || !isEnrolled || lessons.length === 0) return;

    const startTime = Date.now();
    sessionStartRef.current = startTime;

    // Update time spent every 30 seconds
    const interval = setInterval(() => {
      const timeSpent = Math.floor((Date.now() - sessionStartRef.current) / 1000);
      if (timeSpent >= 30) {
        const currentLessonId = lessons[currentLesson]?.id;
        if (currentLessonId) {
          updateVideoProgress(user.id, course.id, currentLessonId, timeSpent, 0);
          sessionStartRef.current = Date.now();
        }
      }
    }, 30000);

    return () => {
      clearInterval(interval);
      // Save any remaining time when component unmounts
      const finalTime = Math.floor((Date.now() - sessionStartRef.current) / 1000);
      if (finalTime > 0 && course && lessons.length > 0) {
        const currentLessonId = lessons[currentLesson]?.id;
        if (currentLessonId) {
          updateVideoProgress(user.id, course.id, currentLessonId, finalTime, 0);
        }
      }
    };
  }, [user, course, isEnrolled, currentLesson, lessons]);

  // Reset session timer when switching lessons
  useEffect(() => {
    if (lastLessonRef.current !== currentLesson) {
      sessionStartRef.current = Date.now();
      lastLessonRef.current = currentLesson;
    }
  }, [currentLesson]);

  useEffect(() => {
    if (!id) return;
    loadCourseData();
  }, [id, user]);

  const loadCourseData = async () => {
    if (!id) return;
    
    setLoading(true);
    const foundCourse = await getCourseById(id);
    if (foundCourse) {
      setCourse(foundCourse);
      const courseLessons = await getCourseLessons(id);
      setLessons(courseLessons);
      
      const count = await getCourseEnrollmentCount(id);
      setEnrollmentCount(count);
      
      if (user) {
        const enrolled = await isEnrolledInCourse(id, user.id);
        setIsEnrolled(enrolled);
        
        // Load progress for enrolled students
        if (enrolled) {
          const progress = await getCourseProgress(user.id, id);
          if (progress) {
            const progressMap: { [key: string]: boolean } = {};
            progress.lessons.forEach(l => {
              progressMap[l.lessonId] = l.completed;
            });
            setLessonProgress(progressMap);
          }
        }
      }
    }
    setLoading(false);
  };

  const handleEnroll = useCallback(async () => {
    if (!user) {
      toast({ title: 'Please login to enroll', variant: 'destructive' });
      navigate('/login');
      return;
    }

    if (course) {
      triggerHaptic('medium');
      const success = await enrollInCourse(course.id, user.id);
      if (success) {
        // Initialize progress tracking
        const lessonIds = lessons.map(l => l.id);
        await initializeCourseProgress(user.id, course.id, lessonIds);
        
        // Create enrollment notification
        await createNotification(
          user.id,
          course.id,
          course.title,
          'course',
          'enrollment',
          `You've successfully enrolled in ${course.title}!`
        );
        
        setIsEnrolled(true);
        setEnrollmentCount(prev => prev + 1);
        toast({ title: 'Successfully enrolled!' });
      } else {
        toast({ title: 'Failed to enroll', variant: 'destructive' });
      }
    }
  }, [user, course, lessons, navigate, toast]);

  const toggleLessonComplete = useCallback(async (lessonId: string) => {
    if (!user || !course || !isEnrolled) return;
    
    triggerHaptic('light');
    const newStatus = !lessonProgress[lessonId];
    await updateLessonProgress(user.id, course.id, lessonId, newStatus, 0);
    
    setLessonProgress(prev => ({ ...prev, [lessonId]: newStatus }));
    
    toast({ 
      title: newStatus ? 'Lesson completed!' : 'Lesson marked incomplete',
      description: newStatus ? 'Keep up the great work!' : undefined
    });
  }, [user, course, isEnrolled, lessonProgress, toast]);

  const handleComment = async () => {
    if (!user) {
      toast({ title: 'Please login to comment', variant: 'destructive' });
      return;
    }

    if (comment.trim() && course) {
      // For now, store comments in localStorage as we don't have a course comments table yet
      const newComment: Comment = {
        id: Date.now().toString(),
        userId: user.id,
        userName: user.name,
        message: comment,
        createdAt: new Date().toISOString(),
      };

      const savedComments = localStorage.getItem(`course-comments-${id}`);
      const existingComments = savedComments ? JSON.parse(savedComments) : [];
      const updatedComments = [...existingComments, newComment];
      localStorage.setItem(`course-comments-${id}`, JSON.stringify(updatedComments));
      setComments(updatedComments);
      setComment('');
      toast({ title: 'Comment added!' });
    }
  };

  // Load comments from localStorage
  useEffect(() => {
    if (!id) return;
    const savedComments = localStorage.getItem(`course-comments-${id}`);
    if (savedComments) {
      setComments(JSON.parse(savedComments));
    }
  }, [id]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p>Loading...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p>Course not found</p>
      </div>
    );
  }

  const instructorColor = getAvatarColor(course.instructorName);

  return (
    <div className="w-full pb-[calc(5rem+var(--sab))]">
      <div className="flex flex-col">
        {/* Video Player with Swipe Navigation */}
        {lessons.length > 0 && currentLesson < lessons.length && (
          <div className="w-full" {...swipeHandlers}>
            {lessons[currentLesson].videoStoragePath || lessons[currentLesson].videoUrl ? (
              <VideoPlayer
                storagePath={lessons[currentLesson].videoStoragePath}
                videoUrl={lessons[currentLesson].videoUrl}
                title={lessons[currentLesson].title}
              />
            ) : (
              <div className="aspect-video bg-muted flex items-center justify-center">
                <p className="text-muted-foreground">No video available for this lesson</p>
              </div>
            )}

            {/* Mobile Lesson Switcher Bar */}
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-card border-b">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPreviousLesson}
                disabled={currentLesson === 0}
                haptic="medium"
                className="h-9 px-2.5"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Prev
              </Button>
              <div className="text-center min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">
                  Lesson {currentLesson + 1} of {lessons.length}
                </p>
                <p className="text-sm font-medium truncate">
                  {lessons[currentLesson].title}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={goToNextLesson}
                disabled={currentLesson === lessons.length - 1}
                haptic="medium"
                className="h-9 px-2.5"
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        <div className="px-4 pt-2 space-y-4">
          {/* Back Button */}
          <BackButton />

          {/* Enroll Button */}
          {!isEnrolled && (
            <Button className="w-full touch-target" size="lg" onClick={handleEnroll}>
              Enroll Now
            </Button>
          )}

          {/* Course Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">{course.title}</CardTitle>
              <CardDescription className="text-sm">{course.description}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <BookOpen className="h-3 w-3" />
                  {lessons.length} Lessons
                </span>
                <span className="flex items-center gap-1">
                  <UserIcon className="h-3 w-3" />
                  {enrollmentCount} Students
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Lesson List */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Lessons</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {lessons.map((lesson, index) => (
                <div
                  key={lesson.id}
                  className={`p-2 rounded transition-colors cursor-pointer ${
                    currentLesson === index
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-accent'
                  }`}
                  onClick={() => setCurrentLesson(index)}
                >
                  <div className="text-sm font-medium flex items-center gap-2">
                    {lessonProgress[lesson.id] ? (
                      <CheckCircle2 className="h-3 w-3 text-green-500 flex-shrink-0" />
                    ) : (
                      <Circle className="h-3 w-3 flex-shrink-0" />
                    )}
                    <span className="flex-1 line-clamp-1">{lesson.title}</span>
                  </div>
                  <div className="text-xs opacity-80 flex items-center gap-1 mt-1 ml-5">
                    <Clock className="h-3 w-3" />
                    {lesson.duration}
                  </div>
                  {isEnrolled && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full mt-2 h-8 text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLessonComplete(lesson.id);
                      }}
                    >
                      {lessonProgress[lesson.id] ? 'Incomplete' : 'Complete'}
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Instructor Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Instructor</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center gap-2">
                <Avatar className="h-10 w-10" style={{ backgroundColor: instructorColor }}>
                  <AvatarFallback className="text-white font-semibold">
                    {course.instructorName[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="font-semibold text-sm">{course.instructorName}</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
