
import React, { useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import './AdminCourses.css';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  difficulty: 'BEGINNER',
  thumbnailUrl: '',
  instructorName: '',
  durationHours: 1,
};

const EMPTY_MODULE = {
  title: '',
  description: '',
  moduleOrder: 1,
};

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [lessons, setLessons] = useState({});
  const [expandedModuleId, setExpandedModuleId] = useState(null);

  const [modules, setModules] = useState({});
  const [expandedCourseId, setExpandedCourseId] = useState(null);
  const EMPTY_LESSON = {
    title: '',
    description: '',
    lessonType: 'TEXT',
    content: '',
    videoUrl: '',
    lessonOrder: 1,
    durationMinutes: 10,
    preview: false,
  };

  const [materials, setMaterials] = useState({});
  const [expandedLessonId, setExpandedLessonId] = useState(null);

  const EMPTY_MATERIAL = {
    title: '',
    description: '',
    file: null,
  };

  const [materialForm, setMaterialForm] = useState(EMPTY_MATERIAL);
  const [materialLessonId, setMaterialLessonId] = useState(null);
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [materialSaving, setMaterialSaving] = useState(false);

  const EMPTY_QUIZ = {
    title: '',
    description: '',
    durationMinutes: 10,
    passingMarks: 5,
    questions: [],
  };

  const [quizzes, setQuizzes] = useState({});
  const [expandedQuizModuleId, setExpandedQuizModuleId] = useState(null);
  const [quizForm, setQuizForm] = useState(EMPTY_QUIZ);
  const [quizModuleId, setQuizModuleId] = useState(null);
  const [editingQuizId, setEditingQuizId] = useState(null);
  const [showQuizForm, setShowQuizForm] = useState(false);
  const [quizSaving, setQuizSaving] = useState(false);

  const [lessonForm, setLessonForm] = useState(EMPTY_LESSON);
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [lessonModuleId, setLessonModuleId] = useState(null);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [lessonSaving, setLessonSaving] = useState(false);
  const [moduleForm, setModuleForm] = useState(EMPTY_MODULE);
  const [editingModuleId, setEditingModuleId] = useState(null);
  const [moduleCourseId, setModuleCourseId] = useState(null);
  const [showModuleForm, setShowModuleForm] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [moduleSaving, setModuleSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCourses = async () => {
    try {
      setLoading(true);
      const response = await api.get('/lms/admin/courses');
      setCourses(Array.isArray(response.data) ? response.data : []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load courses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const loadModules = async (courseId) => {
    try {
      const response = await api.get(`/lms/courses/${courseId}/modules`);
      setModules((previous) => ({
        ...previous,
        [courseId]: Array.isArray(response.data) ? response.data : [],
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load modules.');
    }
  };

  const loadLessons = async (moduleId) => {
    try {
      const response = await api.get(
        `/lms/modules/${moduleId}/lessons`
      );

      setLessons((previous) => ({
        ...previous,
        [moduleId]: Array.isArray(response.data) ? response.data : [],
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load lessons.'
      );
    }
  };

  const toggleLessons = async (moduleId) => {
    setError('');
    setSuccess('');

    if (expandedModuleId === moduleId) {
      setExpandedModuleId(null);
      return;
    }

    setExpandedModuleId(moduleId);
    await loadLessons(moduleId);
  };

  const toggleModules = async (courseId) => {
    setError('');
    setSuccess('');

    if (expandedCourseId === courseId) {
      setExpandedCourseId(null);
      return;
    }

    setExpandedCourseId(courseId);
    await loadModules(courseId);
  };

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const query = search.toLowerCase();

      const matchesSearch =
        course.title?.toLowerCase().includes(query) ||
        course.category?.toLowerCase().includes(query) ||
        course.instructorName?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'PUBLISHED' && course.published) ||
        (statusFilter === 'DRAFT' && !course.published);

      return matchesSearch && matchesStatus;
    });
  }, [courses, search, statusFilter]);

  const publishedCount = courses.filter((c) => c.published).length;
  const draftCount = courses.length - publishedCount;

  const openCreateForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const openEditForm = (course) => {
    setForm({
      title: course.title || '',
      description: course.description || '',
      category: course.category || '',
      difficulty: course.difficulty || 'BEGINNER',
      thumbnailUrl: course.thumbnailUrl || '',
      instructorName: course.instructorName || '',
      durationHours: course.durationHours || 1,
    });
    setEditingId(course.id);
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim() || !form.category.trim()) {
      setError('Course title and category are required.');
      return;
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      category: form.category.trim(),
      instructorName: form.instructorName.trim(),
      durationHours: Number(form.durationHours),
    };

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      if (editingId) {
        await api.put(`/lms/admin/courses/${editingId}`, payload);
        setSuccess('Course updated successfully.');
      } else {
        await api.post('/lms/admin/courses', payload);
        setSuccess('Course created successfully as a draft.');
      }

      closeForm();
      await loadCourses();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to save course. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (course) => {
    const action = course.published ? 'unpublish' : 'publish';

    if (!window.confirm(`Are you sure you want to ${action} "${course.title}"?`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');

      await api.patch(`/lms/admin/courses/${course.id}/publish`, {
        published: !course.published,
      });

      setSuccess(`Course ${action}ed successfully.`);
      await loadCourses();
    } catch (err) {
      setError(err.response?.data?.message || `Unable to ${action} course.`);
    }
  };

  const deleteCourse = async (course) => {
    if (course.published) {
      setError('Unpublish the course before deleting it.');
      return;
    }

    if (!window.confirm(`Delete "${course.title}" permanently?`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      await api.delete(`/lms/admin/courses/${course.id}`);

      setSuccess('Course deleted successfully.');
      if (expandedCourseId === course.id) setExpandedCourseId(null);
      await loadCourses();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete course. It may contain existing learning content.'
      );
    }
  };

  // MODULE MANAGEMENT

  const openCreateModule = (courseId) => {
    const courseModules = modules[courseId] || [];
    const nextOrder = courseModules.length
      ? Math.max(...courseModules.map((m) => m.moduleOrder || 0)) + 1
      : 1;

    setModuleCourseId(courseId);
    setEditingModuleId(null);
    setModuleForm({
      ...EMPTY_MODULE,
      moduleOrder: nextOrder,
    });
    setShowModuleForm(true);
    setError('');
    setSuccess('');
  };

  const openEditModule = (module, courseId) => {
    setModuleCourseId(courseId);
    setEditingModuleId(module.id);
    setModuleForm({
      title: module.title || '',
      description: module.description || '',
      moduleOrder: module.moduleOrder || 1,
    });
    setShowModuleForm(true);
    setError('');
    setSuccess('');
  };

  const closeModuleForm = () => {
    setShowModuleForm(false);
    setEditingModuleId(null);
    setModuleCourseId(null);
    setModuleForm({ ...EMPTY_MODULE });
  };

  const handleModuleSubmit = async (event) => {
    event.preventDefault();

    if (!moduleForm.title.trim()) {
      setError('Module title is required.');
      return;
    }

    const payload = {
      title: moduleForm.title.trim(),
      description: moduleForm.description,
      moduleOrder: Number(moduleForm.moduleOrder),
    };

    try {
      setModuleSaving(true);
      setError('');
      setSuccess('');

      if (editingModuleId) {
        await api.put(`/lms/admin/modules/${editingModuleId}`, payload);
        setSuccess('Module updated successfully.');
      } else {
        await api.post(
          `/lms/admin/courses/${moduleCourseId}/modules`,
          payload
        );
        setSuccess('Module created successfully.');
      }

      const courseId = moduleCourseId;
      closeModuleForm();
      await loadModules(courseId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data ||
        'Unable to save module. Check that its order number is not already used.'
      );
    } finally {
      setModuleSaving(false);
    }
  };

  const deleteModule = async (module, courseId) => {
    if (!window.confirm(`Delete module "${module.title}"?`)) return;

    try {
      setError('');
      setSuccess('');

      await api.delete(`/lms/admin/modules/${module.id}`);

      setSuccess('Module deleted successfully.');
      await loadModules(courseId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete module. Check whether it contains lessons or quizzes.'
      );
    }
  };

  const openCreateLesson = (moduleId, moduleLessons = []) => {
    const nextOrder =
      moduleLessons.length > 0
        ? Math.max(...moduleLessons.map((lesson) => lesson.lessonOrder)) + 1
        : 1;

    setLessonModuleId(moduleId);
    setEditingLessonId(null);
    setLessonForm({
      ...EMPTY_LESSON,
      lessonOrder: nextOrder,
    });
    setShowLessonForm(true);
  };

  const openEditLesson = (moduleId, lesson) => {
    setLessonModuleId(moduleId);
    setEditingLessonId(lesson.id);
    setLessonForm({
      title: lesson.title || '',
      description: lesson.description || '',
      lessonType: lesson.lessonType || 'TEXT',
      content: lesson.content || '',
      videoUrl: lesson.videoUrl || '',
      lessonOrder: lesson.lessonOrder || 1,
      durationMinutes: lesson.durationMinutes || 10,
      preview: Boolean(lesson.preview),
    });
    setShowLessonForm(true);
  };

  const closeLessonForm = () => {
    setShowLessonForm(false);
    setEditingLessonId(null);
    setLessonModuleId(null);
    setLessonForm({ ...EMPTY_LESSON });
  };

  const handleLessonSubmit = async (e) => {
    e.preventDefault();

    if (!lessonForm.title.trim()) {
      setError('Lesson title is required.');
      return;
    }

    if (lessonForm.lessonType === 'TEXT' && !lessonForm.content.trim()) {
      setError('Content is required for text lessons.');
      return;
    }

    if (lessonForm.lessonType === 'VIDEO' && !lessonForm.videoUrl.trim()) {
      setError('Video URL is required for video lessons.');
      return;
    }

    const payload = {
      ...lessonForm,
      title: lessonForm.title.trim(),
      lessonOrder: Number(lessonForm.lessonOrder),
      durationMinutes: Number(lessonForm.durationMinutes),
    };

    try {
      setLessonSaving(true);
      setError('');
      setSuccess('');

      if (editingLessonId) {
        await api.put(`/lms/admin/lessons/${editingLessonId}`, payload);
        setSuccess('Lesson updated successfully.');
      } else {
        await api.post(
          `/lms/admin/modules/${lessonModuleId}/lessons`,
          payload
        );
        setSuccess('Lesson created successfully.');
      }

      await loadLessons(lessonModuleId);
      closeLessonForm();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to save lesson.'
      );
    } finally {
      setLessonSaving(false);
    }
  };

  const deleteLesson = async (lessonId, moduleId) => {
    if (!window.confirm('Are you sure you want to delete this lesson?')) {
      return;
    }

    try {
      setError('');
      setSuccess('');

      await api.delete(`/lms/admin/lessons/${lessonId}`);

      setSuccess('Lesson deleted successfully.');
      await loadLessons(moduleId);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to delete lesson.'
      );
    }
  };

  // QUIZ MANAGEMENT

  const loadQuizzes = async (moduleId) => {
    try {
      const response = await api.get(
        `/lms/admin/modules/${moduleId}/quizzes`
      );

      setQuizzes((previous) => ({
        ...previous,
        [moduleId]: Array.isArray(response.data) ? response.data : [],
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load quizzes.'
      );
    }
  };


  const toggleQuizPublish = async (quiz, moduleId) => {
    const nextPublished = !quiz.published;

    const action = nextPublished ? 'publish' : 'unpublish';

    if (!window.confirm(`Are you sure you want to ${action} this quiz?`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');

      await api.patch(
        `/lms/admin/quizzes/${quiz.id}/publish`,
        { published: nextPublished }
      );

      setSuccess(`Quiz ${action}ed successfully.`);
      await loadQuizzes(moduleId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        `Unable to ${action} quiz.`
      );
    }
  };


  const toggleQuizzes = async (moduleId) => {
    setError('');
    setSuccess('');

    if (expandedQuizModuleId === moduleId) {
      setExpandedQuizModuleId(null);
      return;
    }

    setExpandedQuizModuleId(moduleId);
    await loadQuizzes(moduleId);
  };

  const createEmptyQuestion = (questionOrder = 1) => ({
    questionText: '',
    explanation: '',
    marks: 5,
    questionOrder,
    options: [
      { optionLabel: 'A', optionText: '', correct: true },
      { optionLabel: 'B', optionText: '', correct: false },
      { optionLabel: 'C', optionText: '', correct: false },
      { optionLabel: 'D', optionText: '', correct: false },
    ],
  });

  const openCreateQuiz = (moduleId) => {
    setQuizModuleId(moduleId);
    setEditingQuizId(null);
    setQuizForm({
      ...EMPTY_QUIZ,
      questions: [createEmptyQuestion()],
    });
    setShowQuizForm(true);
    setError('');
    setSuccess('');
  };

  const closeQuizForm = () => {
    setShowQuizForm(false);
    setQuizModuleId(null);
    setEditingQuizId(null);
    setQuizForm({ ...EMPTY_QUIZ });
  };

  const addQuizQuestion = () => {
    setQuizForm((previous) => ({
      ...previous,
      questions: [
        ...previous.questions,
        createEmptyQuestion(previous.questions.length + 1),
      ],
    }));
  };

  const removeQuizQuestion = (questionIndex) => {
    setQuizForm((previous) => ({
      ...previous,
      questions: previous.questions
        .filter((_, index) => index !== questionIndex)
        .map((question, index) => ({
          ...question,
          questionOrder: index + 1,
        })),
    }));
  };

  const updateQuizQuestion = (questionIndex, field, value) => {
    setQuizForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, index) =>
        index === questionIndex
          ? { ...question, [field]: value }
          : question
      ),
    }));
  };

  const updateQuizOption = (questionIndex, optionIndex, field, value) => {
    setQuizForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, qIndex) => {
        if (qIndex !== questionIndex) return question;

        return {
          ...question,
          options: question.options.map((option, oIndex) => {
            if (field === 'correct' && value) {
              return { ...option, correct: oIndex === optionIndex };
            }

            return oIndex === optionIndex
              ? { ...option, [field]: value }
              : option;
          }),
        };
      }),
    }));
  };

  const handleQuizSubmit = async (e) => {
    e.preventDefault();

    if (!quizForm.title.trim()) {
      setError('Quiz title is required.');
      return;
    }

    if (quizForm.questions.length === 0) {
      setError('Add at least one question.');
      return;
    }

    for (let i = 0; i < quizForm.questions.length; i++) {
      const question = quizForm.questions[i];

      if (!question.questionText.trim()) {
        setError(`Question ${i + 1} cannot be empty.`);
        return;
      }

      if (question.options.some((option) => !option.optionText.trim())) {
        setError(`Fill in all four options for question ${i + 1}.`);
        return;
      }

      if (question.options.filter((option) => option.correct).length !== 1) {
        setError(`Question ${i + 1} must have exactly one correct answer.`);
        return;
      }
    }

    const payload = {
      ...quizForm,
      title: quizForm.title.trim(),
      durationMinutes: Number(quizForm.durationMinutes),
      passingMarks: Number(quizForm.passingMarks),
      questions: quizForm.questions.map((question, index) => ({
        ...question,
        questionText: question.questionText.trim(),
        marks: Number(question.marks),
        questionOrder: index + 1,
        options: question.options.map((option) => ({
          ...option,
          optionText: option.optionText.trim(),
        })),
      })),
    };

    try {
      setQuizSaving(true);
      setError('');
      setSuccess('');

      await api.post(
        `/lms/admin/modules/${quizModuleId}/quizzes`,
        payload
      );

      setSuccess('Quiz created successfully as a draft.');
      await loadQuizzes(quizModuleId);
      closeQuizForm();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to create quiz.'
      );
    } finally {
      setQuizSaving(false);
    }
  };

  // MATERIAL MANAGEMENT

  const loadMaterials = async (lessonId) => {
    try {
      const response = await api.get(
        `/lms/admin/lessons/${lessonId}/materials`
      );

      setMaterials((previous) => ({
        ...previous,
        [lessonId]: Array.isArray(response.data) ? response.data : [],
      }));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load materials.'
      );
    }
  };

  const toggleMaterials = async (lessonId) => {
    setError('');
    setSuccess('');

    if (expandedLessonId === lessonId) {
      setExpandedLessonId(null);
      return;
    }

    setExpandedLessonId(lessonId);
    await loadMaterials(lessonId);
  };

  const openMaterialForm = (lessonId) => {
    setMaterialLessonId(lessonId);
    setMaterialForm({ ...EMPTY_MATERIAL });
    setShowMaterialForm(true);
    setError('');
    setSuccess('');
  };

  const closeMaterialForm = () => {
    setShowMaterialForm(false);
    setMaterialLessonId(null);
    setMaterialForm({ ...EMPTY_MATERIAL });
  };

  const handleMaterialSubmit = async (e) => {
    e.preventDefault();

    if (!materialForm.title.trim()) {
      setError('Material title is required.');
      return;
    }

    if (!materialForm.file) {
      setError('Please select a file.');
      return;
    }

    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ];

    if (!allowedTypes.includes(materialForm.file.type)) {
      setError('Only PDF, DOCX and PPTX files are supported.');
      return;
    }

    if (materialForm.file.size > 20 * 1024 * 1024) {
      setError('Maximum file size is 20 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('title', materialForm.title.trim());
    formData.append('description', materialForm.description);
    formData.append('file', materialForm.file);

    try {
      setMaterialSaving(true);
      setError('');
      setSuccess('');

      await api.post(
        `/lms/admin/lessons/${materialLessonId}/materials`,
        formData
      );

      setSuccess('Material uploaded successfully.');

      await loadMaterials(materialLessonId);
      closeMaterialForm();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to upload material.'
      );
    } finally {
      setMaterialSaving(false);
    }
  };

  const deleteMaterial = async (materialId, lessonId) => {
    if (!window.confirm('Delete this material permanently?')) {
      return;
    }

    try {
      setError('');
      setSuccess('');

      await api.delete(`/lms/admin/materials/${materialId}`);

      setSuccess('Material deleted successfully.');
      await loadMaterials(lessonId);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to delete material.'
      );
    }
  };

  return (
    <div className="admin-courses-page">
      <div className="admin-courses-header">
        <div>
          <span className="admin-courses-eyebrow">LEARNING MANAGEMENT</span>
          <h1>Course Management</h1>
          <p>Create courses and organize their learning modules.</p>
        </div>

        <button className="ac-primary-btn" onClick={openCreateForm}>
          + Create Course
        </button>
      </div>

      <div className="ac-stats">
        <div className="ac-stat-card">
          <span>Total Courses</span>
          <strong>{courses.length}</strong>
        </div>
        <div className="ac-stat-card">
          <span>Published</span>
          <strong>{publishedCount}</strong>
        </div>
        <div className="ac-stat-card">
          <span>Drafts</span>
          <strong>{draftCount}</strong>
        </div>
      </div>

      {error && <div className="ac-alert ac-error">{String(error)}</div>}
      {success && <div className="ac-alert ac-success">{success}</div>}

      <div className="ac-toolbar">
        <input
          type="search"
          placeholder="Search courses, categories or instructors..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Courses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Drafts</option>
        </select>
      </div>

      <div className="ac-course-section">
        <div className="ac-section-heading">
          <h2>All Courses</h2>
          <span>{filteredCourses.length} courses</span>
        </div>

        {loading ? (
          <div className="ac-empty">Loading courses...</div>
        ) : filteredCourses.length === 0 ? (
          <div className="ac-empty">
            <div className="ac-empty-icon">📚</div>
            <h3>No courses found</h3>
            <p>Create a course or change your search filters.</p>
          </div>
        ) : (
          <div className="ac-table-wrapper">
            <table className="ac-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCourses.map((course) => (
                  <React.Fragment key={course.id}>
                    <tr>
                      <td>
                        <div className="ac-course-name">
                          {course.thumbnailUrl ? (
                            <img
                              src={course.thumbnailUrl}
                              alt=""
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="ac-course-placeholder">📖</div>
                          )}
                          <div>
                            <strong>{course.title}</strong>
                            <small>{course.instructorName || 'No instructor assigned'}</small>
                          </div>
                        </div>
                      </td>
                      <td>{course.category}</td>
                      <td>
                        <span className="ac-difficulty">{course.difficulty}</span>
                      </td>
                      <td>{course.durationHours || '—'} hours</td>
                      <td>

                        <span className={`ac-status ${course.published ? 'published' : 'draft'}`}>
                          {course.published ? 'Published' : 'Draft'}
                        </span>

                      </td>
                      <td>
                        <div className="ac-actions">
                          <button
                            className="ac-action-btn modules"
                            onClick={() => toggleModules(course.id)}
                          >
                            {expandedCourseId === course.id ? 'Hide Modules' : 'Modules'}
                          </button>
                          <button
                            className="ac-action-btn edit"
                            onClick={() => openEditForm(course)}
                          >
                            Edit
                          </button>
                          <button
                            className="ac-action-btn publish"
                            onClick={() => togglePublish(course)}
                          >
                            {course.published ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            className="ac-action-btn delete"
                            disabled={course.published}
                            onClick={() => deleteCourse(course)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>

                    {expandedCourseId === course.id && (
                      <tr className="ac-module-row">
                        <td colSpan="6">
                          <div className="ac-module-panel">
                            <div className="ac-module-heading">
                              <div>
                                <h3>Course Modules</h3>
                                <p>Manage the learning sections in this course.</p>
                              </div>
                              <button
                                className="ac-primary-btn"
                                onClick={() => openCreateModule(course.id)}
                              >
                                + Add Module
                              </button>
                            </div>

                            {(modules[course.id] || []).length === 0 ? (
                              <div className="ac-module-empty">
                                No modules yet. Add the first module to this course.
                              </div>
                            ) : (
                              <div className="ac-module-list">
                                {(modules[course.id] || [])
                                  .slice()
                                  .sort((a, b) => a.moduleOrder - b.moduleOrder)
                                  .map((module) => (
                                    <div className="ac-module-item" key={module.id}>
                                      <div className="ac-module-number">
                                        {module.moduleOrder}
                                      </div>
                                      <div className="ac-module-info">
                                        <strong>{module.title}</strong>
                                        <p>{module.description || 'No description provided.'}</p>
                                      </div>
                                      <div className="ac-module-actions">
                                        <button
                                          className="ac-action-btn edit"
                                          onClick={() => openEditModule(module, course.id)}
                                        >
                                          Edit
                                        </button>
                                        <button
                                          className="ac-action-btn delete"
                                          onClick={() => deleteModule(module, course.id)}
                                        >
                                          Delete
                                        </button>
                                      </div>
                                      <button
                                        type="button"
                                        className="ac-btn ac-btn-secondary"
                                        onClick={() => toggleLessons(module.id)}
                                      >
                                        {expandedModuleId === module.id ? 'Hide Lessons' : 'Manage Lessons'}
                                      </button>

                                      {expandedModuleId === module.id && (
                                        <div className="ac-lesson-panel">
                                          <div className="ac-lesson-heading">
                                            <div>
                                              <h4>Lessons</h4>
                                              <p>Manage the learning content in this module.</p>
                                            </div>

                                            <button
                                              type="button"
                                              className="ac-btn ac-btn-primary"
                                              onClick={() =>
                                                openCreateLesson(module.id, lessons[module.id] || [])
                                              }
                                            >
                                              + Add Lesson
                                            </button>
                                          </div>

                                          {(lessons[module.id] || []).length === 0 ? (
                                            <p className="ac-empty">No lessons added yet.</p>
                                          ) : (
                                            <div className="ac-lesson-list">
                                              {(lessons[module.id] || [])
                                                .slice()
                                                .sort((a, b) => a.lessonOrder - b.lessonOrder)
                                                .map((lesson) => (
                                                  <div className="ac-lesson-item" key={lesson.id}>
                                                    <div className="ac-lesson-number">
                                                      {lesson.lessonOrder}
                                                    </div>

                                                    <div className="ac-lesson-info">
                                                      <strong>{lesson.title}</strong>
                                                      <span>
                                                        {lesson.lessonType} ·{' '}
                                                        {lesson.durationMinutes || 0} minutes
                                                        {lesson.preview ? ' · Preview' : ''}
                                                      </span>
                                                    </div>

                                                    <div className="ac-module-actions">
                                                      <button
                                                        type="button"
                                                        className="ac-btn ac-btn-secondary"
                                                        onClick={() => openEditLesson(module.id, lesson)}
                                                      >
                                                        Edit
                                                      </button>

                                                      <button
                                                        type="button"
                                                        className="ac-btn ac-btn-danger"
                                                        onClick={() => deleteLesson(lesson.id, module.id)}
                                                      >
                                                        Delete
                                                      </button>
                                                    </div>
                                                    <button
                                                      type="button"
                                                      className="ac-btn ac-btn-secondary"
                                                      onClick={() => toggleMaterials(lesson.id)}
                                                    >
                                                      {expandedLessonId === lesson.id ? 'Hide Materials' : 'Manage Materials'}
                                                    </button>

                                                    {expandedLessonId === lesson.id && (
                                                      <div className="ac-material-panel">
                                                        <div className="ac-material-heading">
                                                          <div>
                                                            <h5>Lesson Materials</h5>
                                                            <p>Upload and manage downloadable learning resources.</p>
                                                          </div>

                                                          <button
                                                            type="button"
                                                            className="ac-btn ac-btn-primary"
                                                            onClick={() => openMaterialForm(lesson.id)}
                                                          >
                                                            + Upload Material
                                                          </button>
                                                        </div>

                                                        {(materials[lesson.id] || []).length === 0 ? (
                                                          <p className="ac-empty">No materials uploaded yet.</p>
                                                        ) : (
                                                          <div className="ac-material-list">
                                                            {(materials[lesson.id] || []).map((material) => (
                                                              <div className="ac-material-item" key={material.id}>
                                                                <div className="ac-material-icon">📄</div>

                                                                <div className="ac-material-info">
                                                                  <strong>{material.title}</strong>
                                                                  <span>
                                                                    {material.originalFilename}
                                                                    {material.fileSize
                                                                      ? ` · ${(material.fileSize / 1024).toFixed(1)} KB`
                                                                      : ''}
                                                                  </span>
                                                                  {material.description && (
                                                                    <p>{material.description}</p>
                                                                  )}
                                                                </div>

                                                                <button
                                                                  type="button"
                                                                  className="ac-btn ac-btn-danger"
                                                                  onClick={() => deleteMaterial(material.id, lesson.id)}
                                                                >
                                                                  Delete
                                                                </button>
                                                              </div>
                                                            ))}
                                                          </div>
                                                        )}
                                                      </div>
                                                    )}

                                                  </div>
                                                ))}
                                            </div>
                                          )}
                                        </div>

                                      )}
                                      <div className="ac-quiz-section">
                                        <div className="ac-quiz-toolbar">
                                          <div>
                                            <h4>Assessments & Quizzes</h4>
                                            <p>Create quizzes to evaluate student understanding.</p>
                                          </div>

                                          <button
                                            type="button"
                                            className="ac-btn ac-btn-secondary"
                                            onClick={() => toggleQuizzes(module.id)}
                                          >
                                            {expandedQuizModuleId === module.id
                                              ? 'Hide Quizzes'
                                              : 'Manage Quizzes'}
                                          </button>
                                        </div>

                                        {expandedQuizModuleId === module.id && (
                                          <div className="ac-quiz-panel">
                                            <div className="ac-quiz-heading">
                                              <h5>Module Quizzes</h5>
                                              <button
                                                type="button"
                                                className="ac-btn ac-btn-primary"
                                                onClick={() => openCreateQuiz(module.id)}
                                              >
                                                + Create Quiz
                                              </button>
                                            </div>

                                            {(quizzes[module.id] || []).length === 0 ? (
                                              <p className="ac-empty">No quizzes created for this module yet.</p>
                                            ) : (

                                              <div className="ac-quiz-list">
                                                {(quizzes[module.id] || []).map((quiz) => (
                                                  <div className="ac-quiz-item" key={quiz.id}>
                                                    <div>
                                                      <strong>{quiz.title}</strong>
                                                      <span>
                                                        {quiz.questions?.length || 0} questions ·{' '}
                                                        {quiz.durationMinutes} minutes ·{' '}
                                                        {quiz.totalMarks} marks
                                                      </span>
                                                    </div>

                                                    <div className="ac-quiz-actions">
                                                      <span className={`ac-status ${quiz.published ? 'published' : 'draft'}`}>
                                                        {quiz.published ? 'Published' : 'Draft'}
                                                      </span>

                                                      <button
                                                        type="button"
                                                        className={`ac-action-btn ${quiz.published ? 'delete' : 'publish'}`}
                                                        onClick={() => toggleQuizPublish(quiz, module.id)}
                                                      >
                                                        {quiz.published ? 'Unpublish' : 'Publish'}
                                                      </button>
                                                    </div>
                                                  </div>
                                                ))}
                                              </div>

                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="ac-modal-backdrop" onClick={closeForm}>
          <div className="ac-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ac-modal-header">
              <div>
                <span className="admin-courses-eyebrow">COURSE DETAILS</span>
                <h2>{editingId ? 'Edit Course' : 'Create New Course'}</h2>
              </div>
              <button className="ac-close-btn" onClick={closeForm}>×</button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Course Title *
                <input name="title" value={form.title} onChange={handleChange}
                  placeholder="e.g. Fundamentals of Modern Agriculture"
                  maxLength={200} required />
              </label>

              <label>
                Description
                <textarea name="description" value={form.description}
                  onChange={handleChange}
                  placeholder="Describe what students will learn..." rows={4} />
              </label>

              <div className="ac-form-grid">
                <label>
                  Category *
                  <input name="category" value={form.category}
                    onChange={handleChange} placeholder="e.g. Agriculture"
                    maxLength={100} required />
                </label>

                <label>
                  Difficulty
                  <select name="difficulty" value={form.difficulty} onChange={handleChange}>
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </label>

                <label>
                  Instructor Name
                  <input name="instructorName" value={form.instructorName}
                    onChange={handleChange} placeholder="Instructor name" />
                </label>

                <label>
                  Duration (hours)
                  <input type="number" name="durationHours"
                    value={form.durationHours} onChange={handleChange}
                    min="1" required />
                </label>
              </div>

              <label>
                Thumbnail Image URL
                <input name="thumbnailUrl" value={form.thumbnailUrl}
                  onChange={handleChange} placeholder="https://example.com/image.jpg" />
              </label>

              <div className="ac-form-note">
                New courses are saved as drafts. Publish them when their learning content is ready.
              </div>

              <div className="ac-modal-actions">
                <button type="button" className="ac-secondary-btn"
                  onClick={closeForm} disabled={saving}>Cancel</button>
                <button type="submit" className="ac-primary-btn" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showModuleForm && (
        <div className="ac-modal-backdrop" onClick={closeModuleForm}>
          <div className="ac-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ac-modal-header">
              <div>
                <span className="admin-courses-eyebrow">MODULE DETAILS</span>
                <h2>{editingModuleId ? 'Edit Module' : 'Add New Module'}</h2>
              </div>
              <button className="ac-close-btn" onClick={closeModuleForm}>×</button>
            </div>

            <form onSubmit={handleModuleSubmit}>
              <label>
                Module Title *
                <input
                  value={moduleForm.title}
                  onChange={(e) => setModuleForm({
                    ...moduleForm,
                    title: e.target.value,
                  })}
                  placeholder="e.g. Introduction to Soil Science"
                  maxLength={200}
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  value={moduleForm.description}
                  onChange={(e) => setModuleForm({
                    ...moduleForm,
                    description: e.target.value,
                  })}
                  placeholder="What will students learn in this module?"
                  rows={4}
                />
              </label>

              <label>
                Module Order *
                <input
                  type="number"
                  min="1"
                  value={moduleForm.moduleOrder}
                  onChange={(e) => setModuleForm({
                    ...moduleForm,
                    moduleOrder: e.target.value,
                  })}
                  required
                />
              </label>

              <div className="ac-form-note">
                Each module must have a unique order number within its course.
                Existing order numbers cannot be reused.
              </div>

              <div className="ac-modal-actions">
                <button type="button" className="ac-secondary-btn"
                  onClick={closeModuleForm} disabled={moduleSaving}>Cancel</button>
                <button type="submit" className="ac-primary-btn" disabled={moduleSaving}>
                  {moduleSaving ? 'Saving...' : editingModuleId ? 'Save Changes' : 'Add Module'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showLessonForm && (
        <div className="ac-modal-backdrop" onClick={closeLessonForm}>
          <div className="ac-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ac-modal-header">
              <div>
                <span className="admin-courses-eyebrow">LESSON DETAILS</span>
                <h2>{editingLessonId ? 'Edit Lesson' : 'Add New Lesson'}</h2>
              </div>
              <button
                type="button"
                className="ac-close-btn"
                onClick={closeLessonForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleLessonSubmit}>
              <label>
                Lesson Title *
                <input
                  value={lessonForm.title}
                  onChange={(e) =>
                    setLessonForm({ ...lessonForm, title: e.target.value })
                  }
                  placeholder="e.g. Understanding Soil Types"
                  maxLength={200}
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  value={lessonForm.description}
                  onChange={(e) =>
                    setLessonForm({ ...lessonForm, description: e.target.value })
                  }
                  placeholder="Brief description of this lesson"
                  rows={3}
                />
              </label>

              <label>
                Lesson Type *
                <select
                  value={lessonForm.lessonType}
                  onChange={(e) =>
                    setLessonForm({
                      ...lessonForm,
                      lessonType: e.target.value,
                      content: '',
                      videoUrl: '',
                    })
                  }
                >
                  <option value="TEXT">Text Lesson</option>
                  <option value="VIDEO">Video Lesson</option>
                </select>
              </label>

              {lessonForm.lessonType === 'TEXT' ? (
                <label>
                  Lesson Content *
                  <textarea
                    value={lessonForm.content}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, content: e.target.value })
                    }
                    placeholder="Enter the complete lesson content..."
                    rows={8}
                    required
                  />
                </label>
              ) : (
                <label>
                  Video URL *
                  <input
                    type="url"
                    value={lessonForm.videoUrl}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, videoUrl: e.target.value })
                    }
                    placeholder="https://..."
                    required
                  />
                </label>
              )}

              <label>
                Lesson Order *
                <input
                  type="number"
                  min="1"
                  value={lessonForm.lessonOrder}
                  onChange={(e) =>
                    setLessonForm({ ...lessonForm, lessonOrder: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Duration (minutes)
                <input
                  type="number"
                  min="1"
                  value={lessonForm.durationMinutes}
                  onChange={(e) =>
                    setLessonForm({
                      ...lessonForm,
                      durationMinutes: e.target.value,
                    })
                  }
                />
              </label>

              <label className="ac-checkbox-label">
                <input
                  type="checkbox"
                  checked={lessonForm.preview}
                  onChange={(e) =>
                    setLessonForm({ ...lessonForm, preview: e.target.checked })
                  }
                />
                Allow students to preview this lesson without enrolling
              </label>

              <div className="ac-form-note">
                Each lesson must have a unique order number within its module.
              </div>

              <div className="ac-modal-actions">
                <button
                  type="button"
                  className="ac-secondary-btn"
                  onClick={closeLessonForm}
                  disabled={lessonSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ac-primary-btn"
                  disabled={lessonSaving}
                >
                  {lessonSaving
                    ? 'Saving...'
                    : editingLessonId
                      ? 'Save Changes'
                      : 'Add Lesson'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showMaterialForm && (
        <div className="ac-modal-backdrop" onClick={closeMaterialForm}>
          <div className="ac-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ac-modal-header">
              <div>
                <h3>Upload Lesson Material</h3>
                <p>Add a downloadable resource for students.</p>
              </div>
              <button
                type="button"
                className="ac-modal-close"
                onClick={closeMaterialForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleMaterialSubmit}>
              <div className="ac-form-group">
                <label>Material Title *</label>
                <input
                  type="text"
                  value={materialForm.title}
                  onChange={(e) =>
                    setMaterialForm({
                      ...materialForm,
                      title: e.target.value,
                    })
                  }
                  placeholder="e.g. Agriculture Study Notes"
                  required
                />
              </div>

              <div className="ac-form-group">
                <label>Description</label>
                <textarea
                  value={materialForm.description}
                  onChange={(e) =>
                    setMaterialForm({
                      ...materialForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Briefly describe this material"
                  rows={3}
                />
              </div>

              <div className="ac-form-group">
                <label>Choose File *</label>
                <input
                  type="file"
                  accept=".pdf,.docx,.pptx"
                  onChange={(e) =>
                    setMaterialForm({
                      ...materialForm,
                      file: e.target.files?.[0] || null,
                    })
                  }
                  required
                />
                <small>
                  Supported formats: PDF, DOCX, PPTX. Maximum size: 20 MB.
                </small>
                {materialForm.file && (
                  <p className="ac-selected-file">
                    Selected: {materialForm.file.name}
                  </p>
                )}
              </div>

              <div className="ac-modal-actions">
                <button
                  type="button"
                  className="ac-btn ac-btn-secondary"
                  onClick={closeMaterialForm}
                  disabled={materialSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ac-btn ac-btn-primary"
                  disabled={materialSaving}
                >
                  {materialSaving ? 'Uploading...' : 'Upload Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showQuizForm && (
        <div
          className="ac-modal-backdrop"
          onClick={closeQuizForm}
        >
          <div
            className="ac-modal ac-quiz-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ac-modal-header">
              <div>
                <span className="admin-courses-eyebrow">
                  ASSESSMENT DETAILS
                </span>
                <h2>Create New Quiz</h2>
              </div>

              <button
                type="button"
                className="ac-close-btn"
                onClick={closeQuizForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleQuizSubmit}>
              <label>
                Quiz Title *
                <input
                  type="text"
                  value={quizForm.title}
                  onChange={(e) =>
                    setQuizForm({
                      ...quizForm,
                      title: e.target.value
                    })
                  }
                  placeholder="e.g. Soil Science Assessment"
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  value={quizForm.description}
                  onChange={(e) =>
                    setQuizForm({
                      ...quizForm,
                      description: e.target.value
                    })
                  }
                  placeholder="Describe what this quiz covers..."
                  rows={3}
                />
              </label>

              <div className="ac-form-grid">
                <label>
                  Duration (minutes) *
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={quizForm.durationMinutes}
                    onChange={(e) =>
                      setQuizForm({
                        ...quizForm,
                        durationMinutes: e.target.value
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Passing Marks *
                  <input
                    type="number"
                    min="0"
                    value={quizForm.passingMarks}
                    onChange={(e) =>
                      setQuizForm({
                        ...quizForm,
                        passingMarks: e.target.value
                      })
                    }
                    required
                  />
                </label>
              </div>

              <div className="ac-quiz-form-heading">
                <h3>Questions</h3>
                <span>
                  {quizForm.questions.length} question(s)
                </span>
              </div>

              {quizForm.questions.map((question, qIndex) => (
                <div className="ac-question-editor" key={qIndex}>
                  <div className="ac-question-editor-header">
                    <strong>Question {qIndex + 1}</strong>

                    <button
                      type="button"
                      className="ac-btn ac-btn-danger"
                      disabled={quizForm.questions.length === 1}
                      onClick={() => removeQuizQuestion(qIndex)}
                    >
                      Remove
                    </button>
                  </div>

                  <label>
                    Question *
                    <textarea
                      value={question.questionText}
                      onChange={(e) =>
                        updateQuizQuestion(
                          qIndex,
                          'questionText',
                          e.target.value
                        )
                      }
                      placeholder="Enter your question..."
                      rows={3}
                      required
                    />
                  </label>

                  <label>
                    Explanation
                    <textarea
                      value={question.explanation}
                      onChange={(e) =>
                        updateQuizQuestion(
                          qIndex,
                          'explanation',
                          e.target.value
                        )
                      }
                      placeholder="Explain why the correct answer is right..."
                      rows={2}
                    />
                  </label>

                  <label>
                    Marks *
                    <input
                      type="number"
                      min="1"
                      value={question.marks}
                      onChange={(e) =>
                        updateQuizQuestion(
                          qIndex,
                          'marks',
                          e.target.value
                        )
                      }
                      required
                    />
                  </label>

                  <div className="ac-options-editor">
                    <strong>Answer Options</strong>
                    <p>Select the radio button beside the correct answer.</p>

                    {question.options.map((option, oIndex) => (
                      <div className="ac-option-editor" key={oIndex}>
                        <span className="ac-option-label">
                          {option.optionLabel}
                        </span>

                        <input
                          type="text"
                          value={option.optionText}
                          onChange={(e) =>
                            updateQuizOption(
                              qIndex,
                              oIndex,
                              'optionText',
                              e.target.value
                            )
                          }
                          placeholder={`Enter option ${option.optionLabel}`}
                          required
                        />

                        <label className="ac-correct-option">
                          <input
                            type="radio"
                            name={`correct-answer-${qIndex}`}
                            checked={option.correct}
                            onChange={() =>
                              updateQuizOption(
                                qIndex,
                                oIndex,
                                'correct',
                                true
                              )
                            }
                          />
                          Correct
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <button
                type="button"
                className="ac-btn ac-btn-secondary"
                onClick={addQuizQuestion}
              >
                + Add Another Question
              </button>

              <div className="ac-form-note">
                The quiz will be saved as a draft. You can publish it
                after reviewing the questions.
              </div>

              <div className="ac-modal-actions">
                <button
                  type="button"
                  className="ac-secondary-btn"
                  onClick={closeQuizForm}
                  disabled={quizSaving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="ac-primary-btn"
                  disabled={quizSaving}
                >
                  {quizSaving ? 'Creating...' : 'Create Quiz'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
