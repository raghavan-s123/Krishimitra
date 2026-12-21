
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import './CourseCatalogue.css';

export default function CourseCatalogue() {
  const [courses, setCourses] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadCourses();
  }, []);

  async function loadCourses() {
    setLoading(true);
    setError('');

    try {
      const [courseResponse, enrollmentResponse] = await Promise.all([
        api.get('/lms/courses'),
        api.get('/lms/my-enrollments')
      ]);

      const courseData = courseResponse.data;
      const enrollmentData = enrollmentResponse.data;

      setCourses(Array.isArray(courseData) ? courseData : courseData.content || []);

      const enrollments = Array.isArray(enrollmentData)
        ? enrollmentData
        : enrollmentData.content || [];

      setEnrolledIds(
        enrollments.map(item => Number(item.courseId ?? item.course?.id))
          .filter(id => Number.isFinite(id))
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load courses. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  const categories = useMemo(() => {
    return [
      'ALL',
      ...new Set(courses.map(course => course.category).filter(Boolean))
    ];
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter(course => {
      const matchesSearch =
        `${course.title || ''} ${course.description || ''} ${course.instructor || ''}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesCategory =
        category === 'ALL' || course.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [courses, search, category]);

  async function handleEnroll(courseId) {
    setEnrollingId(courseId);
    setError('');
    setMessage('');

    try {
      await api.post(`/lms/enroll/${courseId}`);

      setEnrolledIds(previous => [...previous, Number(courseId)]);
      setMessage('Successfully enrolled! You can now start learning.');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Enrollment failed. Please try again.'
      );
    } finally {
      setEnrollingId(null);
    }
  }

  if (loading) {
    return (
      <div className="catalogue-loading">
        <div className="catalogue-spinner" />
        <p>Loading courses...</p>
      </div>
    );
  }

  return (
    <div className="catalogue-page">
      <section className="catalogue-hero">
        <div>
          <span className="catalogue-eyebrow">KRISHIMITRA LEARNING</span>
          <h1>Explore Courses</h1>
          <p>
            Build your agricultural knowledge with structured lessons,
            practical learning materials and assessments.
          </p>
        </div>

        <div className="catalogue-hero-icon">📚</div>
      </section>

      {error && <div className="catalogue-alert error">{error}</div>}
      {message && <div className="catalogue-alert success">{message}</div>}

      <section className="catalogue-toolbar">
        <div className="catalogue-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search courses, topics or instructors..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          {categories.map(item => (
            <option key={item} value={item}>
              {item === 'ALL' ? 'All Categories' : item}
            </option>
          ))}
        </select>
      </section>

      <div className="catalogue-section-heading">
        <div>
          <h2>Available Courses</h2>
          <p>{filteredCourses.length} courses found</p>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="catalogue-empty">
          <div>🌱</div>
          <h3>No courses found</h3>
          <p>Try changing your search or category filter.</p>
        </div>
      ) : (
        <div className="catalogue-grid">
          {filteredCourses.map(course => {
            const enrolled = enrolledIds.includes(Number(course.id));

            return (
              <article className="catalogue-card" key={course.id}>
                <div className="catalogue-card-banner">
                  <span className="catalogue-category">
                    {course.category || 'Agriculture'}
                  </span>
                  <span className="catalogue-card-emoji">🌾</span>
                </div>

                <div className="catalogue-card-body">
                  <div className="catalogue-card-meta">
                    <span>{course.difficulty || 'BEGINNER'}</span>
                    <span>
                      {course.durationHours
                        ? `${course.durationHours} hours`
                        : 'Self-paced'}
                    </span>
                  </div>

                  <h3>{course.title}</h3>

                  <p className="catalogue-description">
                    {course.description || 'Explore this learning course.'}
                  </p>

                  <div className="catalogue-instructor">
                    <span className="instructor-avatar">👨‍🌾</span>
                    <div>
                      <small>Instructor</small>
                      <strong>
                        {course.instructor || 'KrishiMitra Learning Team'}
                      </strong>
                    </div>
                  </div>

                  <div className="catalogue-card-footer">
                    {enrolled ? (
                      <Link
                        to={`/student/course/${course.id}`}
                        className="catalogue-button enrolled"
                      >
                        Continue Learning →
                      </Link>
                    ) : (
                      <button
                        className="catalogue-button"
                        onClick={() => handleEnroll(course.id)}
                        disabled={enrollingId === course.id}
                      >
                        {enrollingId === course.id
                          ? 'Enrolling...'
                          : 'Enroll Now →'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
