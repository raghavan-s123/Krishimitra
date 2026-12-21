
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import './CourseLearning.css';

export default function CourseLearning() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [lessons, setLessons] = useState({});
  const [materials, setMaterials] = useState({});
  const [quizzes, setQuizzes] = useState({});
  const [completedLessons, setCompletedLessons] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [expiresAt, setExpiresAt] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [quizSubmitting, setQuizSubmitting] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    loadCourse();
  }, [courseId]);

  async function loadCourse() {
    setLoading(true);
    setError('');

    try {
      const [courseResponse, moduleResponse, progressResponse] =
        await Promise.all([
          api.get(`/lms/courses/${courseId}`),
          api.get(`/lms/courses/${courseId}/modules`),
          api.get(`/lms/courses/${courseId}/progress`)
        ]);

      setCourse(courseResponse.data);

      const moduleData = Array.isArray(moduleResponse.data)
        ? moduleResponse.data
        : moduleResponse.data.content || [];

      setModules(moduleData);

      const progress = progressResponse.data;

      setCompletedLessons(
        Array.isArray(progress)
          ? progress
          : progress.completedLessonIds ||
            progress.completedLessons ||
            []
      );

      const [lessonResults, quizResults] = await Promise.all([
        Promise.all(
          moduleData.map(async module => {
            const response = await api.get(
              `/lms/modules/${module.id}/lessons`
            );

            const data = Array.isArray(response.data)
              ? response.data
              : response.data.content || [];

            return [module.id, data];
          })
        ),

        Promise.all(
          moduleData.map(async module => {
            try {
              const response = await api.get(
                `/lms/modules/${module.id}/quizzes`
              );

              return [
                module.id,
                Array.isArray(response.data) ? response.data : []
              ];
            } catch (err) {
              console.error('Quiz loading failed:', err);
              return [module.id, []];
            }
          })
        )
      ]);

      const lessonMap = Object.fromEntries(lessonResults);
      setLessons(lessonMap);
      setQuizzes(Object.fromEntries(quizResults));

      const allLessons = Object.values(lessonMap).flat();

      const materialResults = await Promise.all(
        allLessons.map(async lesson => {
          try {
            const response = await api.get(
              `/lms/lessons/${lesson.id}/materials`
            );

            return [
              lesson.id,
              Array.isArray(response.data)
                ? response.data
                : response.data.content || []
            ];
          } catch {
            return [lesson.id, []];
          }
        })
      );

      setMaterials(Object.fromEntries(materialResults));

      if (allLessons.length > 0) {
        setActiveLesson(allLessons[0]);
      }
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message ||
        'Unable to load course content.'
      );
    } finally {
      setLoading(false);
    }
  }

  const allLessons = useMemo(
    () => modules.flatMap(module => lessons[module.id] || []),
    [modules, lessons]
  );

  const progressPercentage = allLessons.length
    ? Math.round(
        (completedLessons.length / allLessons.length) * 100
      )
    : 0;

  async function markComplete() {
    if (!activeLesson || completedLessons.includes(activeLesson.id)) {
      return;
    }

    try {
      setCompleting(true);

      await api.post(
        `/lms/lessons/${activeLesson.id}/complete`
      );

      setCompletedLessons(previous =>
        previous.includes(activeLesson.id)
          ? previous
          : [...previous, activeLesson.id]
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not update lesson progress.'
      );
    } finally {
      setCompleting(false);
    }
  }

  function selectLesson(lesson) {
    setActiveQuiz(null);
    setQuizResult(null);
    setActiveLesson(lesson);
    setError('');
  }

  async function startQuiz(quiz) {
    try {
      setError('');
      setQuizResult(null);
      setAnswers({});
      setActiveLesson(null);
      setActiveQuiz(quiz);

      const response = await api.post(
        `/lms/quizzes/${quiz.id}/start`
      );

      const attempt = response.data;

      setAttemptId(attempt.attemptId);
      setActiveQuiz(attempt.quiz);
      setExpiresAt(attempt.expiresAt);
      setRemainingSeconds(
        Math.max(
          0,
          Math.floor(
            (new Date(attempt.expiresAt).getTime() - Date.now()) / 1000
          )
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to start the quiz.'
      );
      setActiveQuiz(null);
    }
  }

  async function submitQuiz(autoSubmit = false) {
    if (!attemptId || quizSubmitting || quizResult) return;

    try {
      setQuizSubmitting(true);

      const answerPayload = {
        answers: Object.entries(answers).map(
          ([questionId, selectedOptionId]) => ({
            questionId: Number(questionId),
            selectedOptionId: Number(selectedOptionId)
          })
        )
      };

      const response = await api.post(
        `/lms/attempts/${attemptId}/submit`,
        answerPayload
      );

      setQuizResult(response.data);
      setExpiresAt(null);
    } catch (err) {
      console.error('Quiz submission failed:', err);
      setError(
        err.response?.data?.message ||
        (autoSubmit
          ? 'Automatic quiz submission failed. Please try submitting again.'
          : 'Unable to submit your quiz.')
      );
    } finally {
      setQuizSubmitting(false);
    }
  }

  useEffect(() => {
    if (!expiresAt || !attemptId || quizResult) return;

    const updateTimer = () => {
      const seconds = Math.max(
        0,
        Math.ceil(
          (new Date(expiresAt).getTime() - Date.now()) / 1000
        )
      );

      setRemainingSeconds(seconds);

      if (seconds <= 0) {
        submitQuiz(true);
      }
    };

    updateTimer();

    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);
  }, [expiresAt, attemptId, quizResult]);

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(
      remaining
    ).padStart(2, '0')}`;
  }

  function selectOption(questionId, optionId) {
    setAnswers(previous => ({
      ...previous,
      [questionId]: optionId
    }));
  }

  function closeQuiz() {
    setActiveQuiz(null);
    setAttemptId(null);
    setQuizResult(null);
    setExpiresAt(null);
    setAnswers({});
  }

  if (loading) {
    return (
      <div className="course-learning-loading">
        <div className="course-learning-spinner" />
        <p>Preparing your classroom...</p>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="course-learning-error">
        <h2>Unable to open course</h2>
        <p>{error}</p>
        <Link to="/student/my-learning">Back to My Learning</Link>
      </div>
    );
  }

  if (!course) return null;

  const isCompleted =
    activeLesson &&
    completedLessons.includes(activeLesson.id);

  return (
    <div className="course-learning-page">
      <div className="course-learning-breadcrumb">
        <Link to="/student/my-learning">My Learning</Link>
        <span>/</span>
        <span>{course.title}</span>
      </div>

      <section className="course-learning-header">
        <div>
          <span className="course-learning-eyebrow">
            COURSE CLASSROOM
          </span>

          <h1>{course.title}</h1>
          <p>{course.description}</p>

          <div className="course-learning-header-meta">
            <span>{course.category || 'Agriculture'}</span>
            <span>{course.difficulty || 'BEGINNER'}</span>
            <span>
              {course.durationHours
                ? `${course.durationHours} hours`
                : 'Self-paced'}
            </span>
          </div>
        </div>

        <div className="course-learning-header-icon">🌾</div>
      </section>

      <section className="course-learning-progress">
        <div>
          <strong>Your course progress</strong>
          <span>{progressPercentage}% completed</span>
        </div>

        <div className="course-learning-progress-track">
          <div
            className="course-learning-progress-fill"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        <small>
          {completedLessons.length} of {allLessons.length} lessons completed
        </small>
      </section>

      {error && (
        <div className="course-learning-alert">{error}</div>
      )}

      <div className="course-learning-layout">
        <aside className="course-learning-sidebar">
          <h2>Course Content</h2>

          {modules.length === 0 && (
            <p className="course-learning-muted">
              No modules available yet.
            </p>
          )}

          {modules.map((module, index) => {
            const moduleLessons = lessons[module.id] || [];
            const moduleQuizzes = quizzes[module.id] || [];

            return (
              <div className="course-module" key={module.id}>
                <div className="course-module-heading">
                  <span>MODULE {index + 1}</span>
                  <strong>{module.title}</strong>

                  {module.description && (
                    <small>{module.description}</small>
                  )}
                </div>

                {moduleLessons.map(lesson => {
                  const done = completedLessons.includes(lesson.id);
                  const selected = activeLesson?.id === lesson.id;

                  return (
                    <button
                      key={lesson.id}
                      className={`course-lesson-link ${
                        selected ? 'active' : ''
                      }`}
                      onClick={() => selectLesson(lesson)}
                    >
                      <span className="course-lesson-status">
                        {done ? '✓' : '○'}
                      </span>

                      <span className="course-lesson-title">
                        {lesson.title}
                        <small>
                          {lesson.lessonType === 'VIDEO'
                            ? 'Video'
                            : 'Reading'}
                          {lesson.durationMinutes
                            ? ` · ${lesson.durationMinutes} min`
                            : ''}
                        </small>
                      </span>
                    </button>
                  );
                })}

                {moduleQuizzes.length > 0 && (
                  <div className="course-module-quizzes">
                    <div className="course-module-heading">
                      <span>ASSESSMENTS</span>
                    </div>

                    {moduleQuizzes.map(quiz => (
                      <button
                        key={quiz.id}
                        className={`course-lesson-link ${
                          activeQuiz?.id === quiz.id ? 'active' : ''
                        }`}
                        onClick={() => startQuiz(quiz)}
                      >
                        <span className="course-lesson-status">✎</span>

                        <span className="course-lesson-title">
                          {quiz.title}
                          <small>
                            {quiz.durationMinutes} min · {quiz.totalMarks} marks
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </aside>

        <main className="course-learning-content">
          {activeQuiz ? (
            <section className="course-quiz-panel">
              {!attemptId && !quizResult && (
                <div className="course-quiz-instructions">
                  <span className="course-learning-eyebrow">
                    COURSE ASSESSMENT
                  </span>

                  <h2>{activeQuiz.title}</h2>
                  <p>{activeQuiz.description}</p>

                  <div className="course-quiz-meta">
                    <div>
                      <strong>{activeQuiz.durationMinutes}</strong>
                      <span>Minutes</span>
                    </div>
                    <div>
                      <strong>{activeQuiz.totalMarks}</strong>
                      <span>Total marks</span>
                    </div>
                    <div>
                      <strong>{activeQuiz.passingMarks}</strong>
                      <span>Passing marks</span>
                    </div>
                  </div>

                  <p>
                    The timer begins when you start. You can submit your
                    answers before time expires.
                  </p>

                  <button
                    className="course-quiz-submit"
                    onClick={() => startQuiz(activeQuiz)}
                  >
                    Start Quiz
                  </button>
                </div>
              )}

              {attemptId && !quizResult && (
                <>
                  <div className="course-quiz-header">
                    <div>
                      <span className="course-learning-eyebrow">
                        QUIZ IN PROGRESS
                      </span>
                      <h2>{activeQuiz.title}</h2>
                    </div>

                    <div
                      className={`course-quiz-timer ${
                        remainingSeconds <= 60 ? 'warning' : ''
                      }`}
                    >
                      ⏱ {formatTime(remainingSeconds)}
                    </div>
                  </div>

                  <p className="course-quiz-instruction">
                    Select one answer for each question.
                  </p>

                  {(activeQuiz.questions || []).map((question, index) => (
                    <div
                      className="course-quiz-question"
                      key={question.id}
                    >
                      <div className="course-quiz-question-heading">
                        <strong>
                          Question {index + 1}
                        </strong>
                        <span>{question.marks} marks</span>
                      </div>

                      <h3>{question.questionText}</h3>

                      <div className="course-quiz-options">
                        {(question.options || []).map(option => (
                          <label
                            key={option.id}
                            className={`course-quiz-option ${
                              answers[question.id] === option.id
                                ? 'selected'
                                : ''
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${question.id}`}
                              checked={
                                answers[question.id] === option.id
                              }
                              onChange={() =>
                                selectOption(question.id, option.id)
                              }
                            />

                            <span className="course-quiz-option-label">
                              {option.optionLabel}.
                            </span>

                            <span>{option.optionText}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="course-quiz-footer">
                    <span>
                      {Object.keys(answers).length} of{' '}
                      {(activeQuiz.questions || []).length} answered
                    </span>

                    <button
                      className="course-quiz-submit"
                      onClick={() => {
                        if (
                          window.confirm(
                            'Are you sure you want to submit this quiz?'
                          )
                        ) {
                          submitQuiz();
                        }
                      }}
                      disabled={quizSubmitting}
                    >
                      {quizSubmitting ? 'Submitting...' : 'Submit Quiz'}
                    </button>
                  </div>
                </>
              )}

              {quizResult && (
                <div className="course-quiz-result">
                  <div
                    className={`course-quiz-result-status ${
                      quizResult.passed ? 'passed' : 'failed'
                    }`}
                  >
                    {quizResult.passed ? '✓ Passed' : '✕ Not Passed'}
                  </div>

                  <h2>{quizResult.quizTitle}</h2>

                  <div className="course-quiz-score">
                    <strong>
                      {quizResult.score}/{quizResult.totalMarks}
                    </strong>
                    <span>Your score</span>
                  </div>

                  <div className="course-quiz-result-stats">
                    <div>
                      <strong>
                        {Number(quizResult.percentage || 0).toFixed(1)}%
                      </strong>
                      <span>Percentage</span>
                    </div>

                    <div>
                      <strong>{quizResult.passingMarks}</strong>
                      <span>Passing marks</span>
                    </div>

                    <div>
                      <strong>{quizResult.status}</strong>
                      <span>Attempt status</span>
                    </div>
                  </div>

                  <h3>Answer Review</h3>

                  {(quizResult.questionResults || []).map(
                    (result, index) => (
                      <div
                        className="course-quiz-review"
                        key={result.questionId}
                      >
                        <strong>
                          Question {index + 1}: {result.questionText}
                        </strong>

                        <p>
                          <b>Correct answer:</b>{' '}
                          {result.correctOptionLabel}.{' '}
                          {result.correctOptionText}
                        </p>

                        <p>
                          <b>Your result:</b>{' '}
                          {result.correct ? 'Correct' : 'Incorrect'}
                        </p>

                        <p>
                          <b>Marks:</b>{' '}
                          {result.marksAwarded}/{result.maximumMarks}
                        </p>

                        {result.explanation && (
                          <p>
                            <b>Explanation:</b> {result.explanation}
                          </p>
                        )}
                      </div>
                    )
                  )}

                  <button
                    className="course-quiz-submit"
                    onClick={closeQuiz}
                  >
                    Back to Course
                  </button>
                </div>
              )}
            </section>
          ) : !activeLesson ? (
            <div className="course-learning-empty">
              <h2>Select a lesson or quiz</h2>
              <p>Choose content from the course sidebar to begin learning.</p>
            </div>
          ) : (
            <>
              <div className="active-lesson-heading">
                <span>
                  {activeLesson.lessonType === 'VIDEO'
                    ? 'VIDEO LESSON'
                    : 'READING LESSON'}
                </span>

                <h2>{activeLesson.title}</h2>
                <p>{activeLesson.description}</p>
              </div>

              {activeLesson.lessonType === 'VIDEO' &&
  activeLesson.videoUrl && (
    <div className="course-video-container">
      {(() => {
        const url = activeLesson.videoUrl.trim();
        let videoId = null;

        try {
          const parsedUrl = new URL(url);

          if (parsedUrl.hostname === 'youtu.be') {
            videoId = parsedUrl.pathname.slice(1);
          } else if (
            parsedUrl.hostname.includes('youtube.com') &&
            parsedUrl.pathname === '/watch'
          ) {
            videoId = parsedUrl.searchParams.get('v');
          } else if (
            parsedUrl.hostname.includes('youtube.com') &&
            parsedUrl.pathname.startsWith('/embed/')
          ) {
            videoId = parsedUrl.pathname.split('/')[2];
          }
        } catch {
          videoId = null;
        }

        return videoId ? (
          <iframe
            src={`https://www.youtube.com/embed/${videoId}`}
            title={activeLesson.title || 'Lesson video'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <video
            controls
            preload="metadata"
            src={url}
          >
            Your browser does not support video playback.
          </video>
        );
      })()}
    </div>
  )}

              {activeLesson.content && (
                <article className="course-lesson-content">
                  {activeLesson.content
                    .split('\n')
                    .map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                </article>
              )}

              {!activeLesson.content &&
                activeLesson.lessonType !== 'VIDEO' && (
                  <div className="course-learning-empty">
                    <p>
                      No reading content has been added to this lesson yet.
                    </p>
                  </div>
                )}

              <section className="course-materials">
                <h3>Study Materials</h3>

                {(materials[activeLesson.id] || []).length === 0 ? (
                  <p>No study materials available for this lesson.</p>
                ) : (
                  (materials[activeLesson.id] || []).map(material => (
                    <div
                      className="course-material-item"
                      key={material.id}
                    >
                      <div>
                        <span>📄</span>
                        <div>
                          <strong>{material.title}</strong>
                          <small>
                            {material.description || 'Study resource'}
                          </small>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="course-download-btn"
                        onClick={async () => {
                          try {
                            const response = await api.get(
                              `/lms/materials/${material.id}/download`,
                              { responseType: 'blob' }
                            );

                            const blobUrl = window.URL.createObjectURL(
                              new Blob([response.data], {
                                type:
                                  response.headers['content-type'] ||
                                  'application/pdf'
                              })
                            );

                            const link = document.createElement('a');
                            link.href = blobUrl;
                            link.download =
                              material.originalFilename ||
                              `study-material-${material.id}.pdf`;

                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);

                            window.URL.revokeObjectURL(blobUrl);
                          } catch (err) {
                            console.error(err);
                            alert(
                              'Unable to download the study material.'
                            );
                          }
                        }}
                      >
                        Download ↓
                      </button>
                    </div>
                  ))
                )}
              </section>

              <div className="course-lesson-actions">
                <span>
                  {isCompleted
                    ? '✓ Lesson completed'
                    : 'Finish this lesson to update your progress.'}
                </span>

                <button
                  onClick={markComplete}
                  disabled={isCompleted || completing}
                >
                  {isCompleted
                    ? 'Completed'
                    : completing
                      ? 'Saving...'
                      : 'Mark as Complete ✓'}
                </button>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
