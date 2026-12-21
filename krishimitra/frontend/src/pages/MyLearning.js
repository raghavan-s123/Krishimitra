
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import './MyLearning.css';

export default function MyLearning() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadEnrollments();
  }, []);

  async function loadEnrollments() {
    try {
      setLoading(true);
      const response = await api.get('/lms/my-enrollments');

      const data = response.data;
      setEnrollments(Array.isArray(data) ? data : data.content || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load your enrolled courses.'
      );
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="learning-loading">
        <div className="learning-spinner" />
        <p>Loading your learning journey...</p>
      </div>
    );
  }

  return (
    <div className="my-learning-page">
      <section className="learning-hero">
        <div>
          <span>YOUR LEARNING JOURNEY</span>
          <h1>My Learning</h1>
          <p>Track your progress and continue building your knowledge.</p>
        </div>
        <div className="learning-hero-icon">🎓</div>
      </section>

      {error && <div className="learning-error">{error}</div>}

      <div className="learning-summary">
        <div className="learning-stat">
          <span>Enrolled Courses</span>
          <strong>{enrollments.length}</strong>
        </div>
        <div className="learning-stat">
          <span>Completed Courses</span>
          <strong>
            {enrollments.filter(item =>
              (item.status || '').toUpperCase() === 'COMPLETED'
            ).length}
          </strong>
        </div>
        <div className="learning-stat">
          <span>In Progress</span>
          <strong>
            {enrollments.filter(item =>
              (item.status || '').toUpperCase() === 'ACTIVE'
            ).length}
          </strong>
        </div>
      </div>

      <div className="learning-heading">
        <h2>My Courses</h2>
        <Link to="/student/courses">Explore more courses →</Link>
      </div>

      {enrollments.length === 0 ? (
        <div className="learning-empty">
          <div>🌱</div>
          <h3>Your learning journey starts here</h3>
          <p>You haven't enrolled in any courses yet.</p>
          <Link to="/student/courses">Browse Courses</Link>
        </div>
      ) : (
        <div className="learning-course-list">
          {enrollments.map(item => {
            const courseId = item.courseId ?? item.course?.id;
            const courseTitle =
              item.courseTitle ||
              item.course?.title ||
              `Course ${courseId}`;

            const progress = Math.max(
              0,
              Math.min(100, Number(item.progressPercentage) || 0)
            );

            const completed =
              (item.status || '').toUpperCase() === 'COMPLETED';

            return (
              <article className="learning-course-card" key={item.id || courseId}>
                <div className="learning-course-icon">🌾</div>

                <div className="learning-course-details">
                  <div className="learning-course-topline">
                    <span>{item.status || 'ACTIVE'}</span>
                    <strong>{progress}%</strong>
                  </div>

                  <h3>{courseTitle}</h3>

                  <div className="learning-progress-track">
                    <div
                      className="learning-progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <p>
                    {completed
                      ? 'You have completed this course.'
                      : 'Keep going! Continue with your next lesson.'}
                  </p>

                  <Link
                    to={`/student/course/${courseId}`}
                    className="learning-continue-button"
                  >
                    {completed ? 'Review Course →' : 'Continue Learning →'}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
