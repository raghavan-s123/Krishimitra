
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import './StudentDashboard.css';

export default function StudentDashboard() {
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const student = JSON.parse(localStorage.getItem('user') || '{}');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');

    try {
      const [courseResponse, enrollmentResponse] = await Promise.all([
        api.get('/lms/courses'),
        api.get('/lms/my-enrollments')
      ]);

      setCourses(courseResponse.data || []);
      setEnrollments(enrollmentResponse.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load your learning dashboard. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.map(item => item.courseId)),
    [enrollments]
  );

  const enrolledCourses = useMemo(
    () => courses.filter(course => enrolledCourseIds.has(course.id)),
    [courses, enrolledCourseIds]
  );

  const availableCourses = useMemo(
    () => courses.filter(course => !enrolledCourseIds.has(course.id)),
    [courses, enrolledCourseIds]
  );

  const completedCourses = enrollments.filter(
    item => item.status === 'COMPLETED'
  ).length;

  const averageProgress = enrollments.length
    ? Math.round(
        enrollments.reduce(
          (total, item) => total + (item.progressPercentage || 0),
          0
        ) / enrollments.length
      )
    : 0;

  const firstName = student.fullName?.split(' ')[0] || 'Student';

  if (loading) {
    return (
      <div className="student-page">
        <div className="student-loading">Preparing your learning dashboard...</div>
      </div>
    );
  }

  return (
    <div className="student-page">
      <section className="student-welcome">
        <div>
          <span className="student-eyebrow">KRISHIMITRA LEARNING</span>
          <h1>Welcome back, {firstName}!</h1>
          <p>
            Grow your agricultural knowledge, develop new skills,
            and continue your learning journey.
          </p>
          <Link to="/student/courses" className="student-primary-button">
            Explore courses <span>→</span>
          </Link>
        </div>

        <div className="welcome-illustration" aria-hidden="true">
          <span>🌱</span>
          <div>Learn. Grow. Cultivate.</div>
        </div>
      </section>

      {error && (
        <div className="student-error">
          {error}
          <button onClick={loadDashboard}>Retry</button>
        </div>
      )}

      <section className="student-stats">
        <div className="student-stat-card">
          <span className="stat-icon">📚</span>
          <div>
            <strong>{enrollments.length}</strong>
            <span>Enrolled courses</span>
          </div>
        </div>

        <div className="student-stat-card">
          <span className="stat-icon">🏆</span>
          <div>
            <strong>{completedCourses}</strong>
            <span>Completed courses</span>
          </div>
        </div>

        <div className="student-stat-card">
          <span className="stat-icon">📈</span>
          <div>
            <strong>{averageProgress}%</strong>
            <span>Average progress</span>
          </div>
        </div>
      </section>

      <section className="student-section">
        <div className="student-section-heading">
          <div>
            <span className="student-eyebrow">YOUR CLASSROOM</span>
            <h2>Continue learning</h2>
            <p>Pick up where you left off.</p>
          </div>
          <Link to="/student/my-learning" className="student-text-link">
            View all →
          </Link>
        </div>

        {enrolledCourses.length === 0 ? (
          <div className="student-empty">
            <span>📖</span>
            <h3>Your learning journey starts here</h3>
            <p>You haven't enrolled in a course yet.</p>
            <Link to="/student/courses" className="student-primary-button">
              Browse courses
            </Link>
          </div>
        ) : (
          <div className="student-course-grid">
            {enrolledCourses.map(course => {
              const enrollment = enrollments.find(
                item => item.courseId === course.id
              );

              const progress = enrollment?.progressPercentage || 0;

              return (
                <article className="student-course-card" key={course.id}>
                  <div className="student-course-cover">
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.title} />
                    ) : (
                      <span>🌾</span>
                    )}
                    <span className="course-category">{course.category}</span>
                  </div>

                  <div className="student-course-content">
                    <span className="course-level">{course.difficulty}</span>
                    <h3>{course.title}</h3>
                    <p>{course.description}</p>

                    <div className="course-progress-heading">
                      <span>Your progress</span>
                      <strong>{progress}%</strong>
                    </div>

                    <div className="course-progress-track">
                      <div
                        className="course-progress-fill"
                        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                      />
                    </div>

                    <Link
                      to={`/student/course/${course.id}`}
                      className="student-course-button"
                    >
                      {progress === 100 ? 'Review course' : 'Continue learning'}
                      <span>→</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="student-section">
        <div className="student-section-heading">
          <div>
            <span className="student-eyebrow">KEEP EXPLORING</span>
            <h2>Discover new courses</h2>
            <p>Build practical knowledge for modern agriculture.</p>
          </div>
          <Link to="/student/courses" className="student-text-link">
            Browse all →
          </Link>
        </div>

        {availableCourses.length === 0 ? (
          <div className="student-empty compact-empty">
            <h3>You're all caught up!</h3>
            <p>There are no other published courses available right now.</p>
          </div>
        ) : (
          <div className="student-course-grid">
            {availableCourses.slice(0, 3).map(course => (
              <article className="student-course-card" key={course.id}>
                <div className="student-course-cover">
                  {course.thumbnailUrl ? (
                    <img src={course.thumbnailUrl} alt={course.title} />
                  ) : (
                    <span>🌱</span>
                  )}
                  <span className="course-category">{course.category}</span>
                </div>

                <div className="student-course-content">
                  <span className="course-level">{course.difficulty}</span>
                  <h3>{course.title}</h3>
                  <p>{course.description}</p>

                  <div className="course-meta">
                    <span>👨‍🌾 {course.instructorName || 'KrishiMitra Team'}</span>
                    <span>◷ {course.durationHours || '—'} hours</span>
                  </div>

                  <Link
                    to="/student/courses"
                    className="student-course-button"
                  >
                    View course <span>→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
