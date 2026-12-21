
import React, { useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import './AssessmentHistory.css';

function formatDate(value) {
  if (!value) return 'Not submitted';

  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getDuration(startedAt, submittedAt) {
  if (!startedAt || !submittedAt) return '—';

  const seconds = Math.max(
    0,
    Math.floor(
      (new Date(submittedAt) - new Date(startedAt)) / 1000
    )
  );

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}m ${remainingSeconds}s`;
}

function getStatusLabel(status) {
  switch ((status || '').toUpperCase()) {
    case 'SUBMITTED':
      return 'Submitted';
    case 'TIMED_OUT':
      return 'Timed out';
    case 'IN_PROGRESS':
      return 'In progress';
    default:
      return status || 'Unknown';
  }
}

export default function AssessmentHistory() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [result, setResult] = useState(null);
  const [quizDetails, setQuizDetails] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    try {
      setLoading(true);
      setError('');

      const response = await api.get('/lms/attempts/history');

      const data = response.data;

      setAttempts(
        Array.isArray(data) ? data : data?.content || data?.value || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load your assessment history.'
      );
    } finally {
      setLoading(false);
    }
  }

  const completedAttempts = attempts.filter(
    item => item.status !== 'IN_PROGRESS'
  );

  const averageScore = completedAttempts.length
    ? completedAttempts.reduce(
        (total, item) => total + Number(item.percentage || 0), 0
      ) / completedAttempts.length
    : 0;

  const passedAttempts = completedAttempts.filter(
    item => item.status === 'SUBMITTED' && item.passed
  ).length;

  const passRate = completedAttempts.length
    ? (passedAttempts / completedAttempts.length) * 100
    : 0;

  const filteredAttempts = useMemo(() => {
    return attempts.filter(item => {
      const query = search.toLowerCase();

      const matchesSearch =
        (item.quizTitle || '').toLowerCase().includes(query) ||
        (item.courseTitle || '').toLowerCase().includes(query) ||
        (item.moduleTitle || '').toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'ALL' ||
        item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [attempts, search, statusFilter]);

  async function openReview(attempt) {
    if (attempt.status === 'IN_PROGRESS') return;

    try {
      setSelectedAttempt(attempt);
      setResult(null);
      setQuizDetails(null);
      setReviewError('');
      setReviewLoading(true);

      const response = await api.get(
        `/lms/attempts/${attempt.attemptId}/result`
      );

      setResult(response.data);

      // Retrieve option text so the review can show the student's
      // selected answer, not just its database ID.
      try {
        const quizResponse = await api.get(
          `/lms/quizzes/${attempt.quizId}`
        );

        setQuizDetails(quizResponse.data);
      } catch {
        // The result remains viewable even if quiz details
        // cannot be retrieved.
      }
    } catch (err) {
      setReviewError(
        err.response?.data?.message ||
        'Unable to retrieve this attempt result.'
      );
    } finally {
      setReviewLoading(false);
    }
  }

  function closeReview() {
    setSelectedAttempt(null);
    setResult(null);
    setQuizDetails(null);
    setReviewError('');
  }

  function getSelectedOption(questionResult) {
    if (!questionResult.selectedOptionId || !quizDetails?.questions) {
      return null;
    }

    const question = quizDetails.questions.find(
      item => item.id === questionResult.questionId
    );

    return question?.options?.find(
      option => option.id === questionResult.selectedOptionId
    ) || null;
  }

  if (loading) {
    return (
      <div className="assessment-loading">
        <div className="assessment-spinner" />
        <p>Loading your assessment history...</p>
      </div>
    );
  }

  return (
    <div className="assessment-page">
      <section className="assessment-hero">
        <div>
          <span className="assessment-eyebrow">YOUR PERFORMANCE</span>
          <h1>Assessment History</h1>
          <p>
            Review your quiz attempts, track your performance
            and learn from every assessment.
          </p>
        </div>
        <div className="assessment-hero-icon">📝</div>
      </section>

      {error && (
        <div className="assessment-error">
          {error}
          <button onClick={loadHistory}>Retry</button>
        </div>
      )}

      <section className="assessment-stats">
        <article className="assessment-stat-card">
          <span>Total Attempts</span>
          <strong>{attempts.length}</strong>
          <small>Across all quizzes</small>
        </article>

        <article className="assessment-stat-card">
          <span>Average Score</span>
          <strong>{averageScore.toFixed(1)}%</strong>
          <small>Completed attempts</small>
        </article>

        <article className="assessment-stat-card">
          <span>Pass Rate</span>
          <strong>{passRate.toFixed(1)}%</strong>
          <small>{passedAttempts} passed assessments</small>
        </article>
      </section>

      <section className="assessment-history-section">
        <div className="assessment-section-heading">
          <div>
            <h2>Your Attempts</h2>
            <p>All your quiz attempts, arranged from newest to oldest.</p>
          </div>

          <span>{filteredAttempts.length} records</span>
        </div>

        <div className="assessment-filters">
          <input
            type="text"
            placeholder="Search quizzes or courses..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="TIMED_OUT">Timed out</option>
            <option value="IN_PROGRESS">In progress</option>
          </select>
        </div>

        {filteredAttempts.length === 0 ? (
          <div className="assessment-empty">
            <div>📚</div>
            <h3>No assessment attempts found</h3>
            <p>
              {attempts.length === 0
                ? 'Your quiz results will appear here after you take an assessment.'
                : 'Try changing your search or filter.'}
            </p>
          </div>
        ) : (
          <div className="assessment-attempt-list">
            {filteredAttempts.map((attempt, index) => {
              const timedOut = attempt.status === 'TIMED_OUT';
              const inProgress = attempt.status === 'IN_PROGRESS';
              const passed =
                attempt.status === 'SUBMITTED' && attempt.passed;

              return (
                <article
                  className="assessment-attempt-card"
                  key={attempt.attemptId}
                >
                  <div className="assessment-attempt-number">
                    #{filteredAttempts.length - index}
                  </div>

                  <div className="assessment-attempt-info">
                    <div className="assessment-attempt-topline">
                      <span>{attempt.courseTitle}</span>
                      <span className={`assessment-status ${
                        inProgress
                          ? 'status-progress'
                          : timedOut
                            ? 'status-timeout'
                            : passed
                              ? 'status-passed'
                              : 'status-failed'
                      }`}>
                        {inProgress
                          ? 'In progress'
                          : timedOut
                            ? 'Timed out'
                            : passed
                              ? 'Passed'
                              : 'Not passed'}
                      </span>
                    </div>

                    <h3>{attempt.quizTitle}</h3>

                    <p>{attempt.moduleTitle}</p>

                    <div className="assessment-attempt-meta">
                      <span>{formatDate(attempt.startedAt)}</span>
                      <span>
                        Duration: {getDuration(
                          attempt.startedAt,
                          attempt.submittedAt
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="assessment-attempt-score">
                    <strong>
                      {attempt.score}/{attempt.totalMarks}
                    </strong>
                    <span>{Number(attempt.percentage || 0).toFixed(1)}%</span>
                  </div>

                  <div className="assessment-attempt-action">
                    <button
                      disabled={inProgress}
                      onClick={() => openReview(attempt)}
                    >
                      {inProgress ? 'In progress' : 'Review Attempt'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {selectedAttempt && (
        <div className="assessment-modal-backdrop" onClick={closeReview}>
          <section
            className="assessment-review-modal"
            onClick={event => event.stopPropagation()}
          >
            <div className="assessment-modal-header">
              <div>
                <span className="assessment-eyebrow">ATTEMPT REVIEW</span>
                <h2>{selectedAttempt.quizTitle}</h2>
              </div>

              <button
                className="assessment-close-button"
                onClick={closeReview}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            {reviewLoading ? (
              <div className="assessment-review-loading">
                <div className="assessment-spinner" />
                <p>Retrieving your answers...</p>
              </div>
            ) : reviewError ? (
              <div className="assessment-error">{reviewError}</div>
            ) : result ? (
              <div className="assessment-review-body">
                <div className="assessment-review-summary">
                  <div>
                    <span>Final Score</span>
                    <strong>{result.score}/{result.totalMarks}</strong>
                  </div>
                  <div>
                    <span>Percentage</span>
                    <strong>{Number(result.percentage).toFixed(1)}%</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong>
                      {result.status === 'TIMED_OUT'
                        ? 'Timed out'
                        : result.passed
                          ? 'Passed'
                          : 'Not passed'}
                    </strong>
                  </div>
                </div>

                <div className="assessment-review-dates">
                  <span>Started: {formatDate(result.startedAt)}</span>
                  <span>Submitted: {formatDate(result.submittedAt)}</span>
                </div>

                <h3 className="assessment-review-title">
                  Question-wise Review
                </h3>

                {result.questionResults.map((question, index) => {
                  const selectedOption = getSelectedOption(question);

                  return (
                    <article
                      className="assessment-review-question"
                      key={question.questionId}
                    >
                      <div className="assessment-review-question-heading">
                        <strong>Question {index + 1}</strong>
                        <span className={
                          question.correct ? 'answer-correct' : 'answer-wrong'
                        }>
                          {question.correct
                            ? 'Correct'
                            : 'Incorrect'}
                        </span>
                      </div>

                      <h4>{question.questionText}</h4>

                      <div className="assessment-answer-line">
                        <span>Your answer</span>
                        <strong>
                          {selectedOption
                            ? `${selectedOption.optionLabel}. ${selectedOption.optionText}`
                            : 'Not answered'}
                        </strong>
                      </div>

                      <div className="assessment-answer-line correct-answer-line">
                        <span>Correct answer</span>
                        <strong>
                          {question.correctOptionLabel}. {question.correctOptionText}
                        </strong>
                      </div>

                      {question.explanation && (
                        <div className="assessment-explanation">
                          <strong>Explanation</strong>
                          <p>{question.explanation}</p>
                        </div>
                      )}

                      <div className="assessment-question-marks">
                        Marks awarded: {question.marksAwarded}/
                        {question.maximumMarks}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
