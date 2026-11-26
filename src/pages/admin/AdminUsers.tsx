import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { useImpersonation, ImpersonatedRole } from '@/contexts/ImpersonationContext';
import { 
  LogOut,
  Loader2,
  Users,
  ChevronDown,
  ChevronRight,
  Shield,
  User,
  GraduationCap,
  Key,
  Plus,
  Home,
  Edit2,
  Search,
  MessageCircle,
  BookOpen,
  Clock,
  Trash2,
  Users2,
  UserPlus,
  Eye,
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  FileCheck2,
  Lock
} from 'lucide-react';
import { MfaResetDialog } from '@/components/admin/MfaResetDialog';
import { LoginLockBadge } from '@/components/admin/LoginLockBadge';
import { fetchLoginLocks, type LoginLock } from '@/lib/loginLocks';
import { fetchMfaOverview, type MfaUserStatus } from '@/lib/mfaOverview';
import { BackgroundCheckDialog } from '@/components/admin/BackgroundCheckDialog';
import { backgroundCheckStatus, fetchBackgroundChecks, formatItDate, type BackgroundCheck } from '@/lib/backgroundChecks';
import { LessonBalanceManager } from '@/components/admin/LessonBalanceManager';
import { SubscriptionPauseDialog } from '@/components/admin/SubscriptionPauseDialog';
import { SubscriptionPauseButton } from '@/components/admin/SubscriptionPauseBadge';
import { useSubscriptionPauses } from '@/hooks/useSubscriptionPauses';
import { CsvImportDialog, CsvMenu } from '@/components/admin/CsvImportDialog';
import { downloadCsv } from '@/lib/csv';
import { TRASH_RECOVERY_HINT } from '@/lib/trash';
import { todayStamp } from '@/lib/csvImport';
import { applyStudents, loadStudentsCsvContext, planStudents, STUDENT_COLUMNS, studentsTemplateCsv, studentsToCsv } from '@/lib/studentsCsv';
import { fetchChildIds, fetchGuardianLinks, saveParentChildren, type GuardianLink } from '@/lib/familyClient';
import { fetchExtraMeetingLinks, type ExtraMeetingLink } from '@/lib/extraMeetingLinks';
import { ExtraMeetingLinkButton } from '@/components/admin/ExtraMeetingLinkButton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Checkbox } from "@/components/ui/checkbox";

interface Profile {
  id: string;
  full_name: string;
  role: 'student' | 'parent';
  parent_id: string | null;
  avatar_id: number;
  total_points: number;
  lesson_balance: number;
  created_at: string;
  email?: string;
  isAdmin?: boolean;
  isTeacher?: boolean;
  isParentRole?: boolean;
  username?: string | null;
  teacherCourses?: string[];
}

interface Course {
  id: string;
  title: string;
  emoji: string;
}

interface TeacherProfile {
  user_id: string;
  phone: string | null;
  availability: AvailabilitySlot[];
}

interface AvailabilitySlot {
  day: string;
  startTime: string;
  endTime: string;
}

interface Enrollment {
  id: string;
  course_id: string;
  student_id: string;
  status: string;
}

interface TeacherCourse {
  teacher_id: string;
  course_id: string;
}

export default function AdminUsers() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedFamilies, setExpandedFamilies] = useState<Set<string>>(new Set());
  const [passwordDialog, setPasswordDialog] = useState<{ open: boolean; userId: string; userName: string }>({ open: false, userId: '', userName: '' });
  const [newPassword, setNewPassword] = useState('');
  const [courseDialog, setCourseDialog] = useState<{ open: boolean; userId: string; userName: string }>({ open: false, userId: '', userName: '' });
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [editingChild, setEditingChild] = useState<{ id: string; username: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'parent' | 'student' | 'admin' | 'teacher' | 'parentRole'>('all');
  const [teacherCourseDialog, setTeacherCourseDialog] = useState<{ open: boolean; userId: string; userName: string }>({ open: false, userId: '', userName: '' });
  const [selectedTeacherCourses, setSelectedTeacherCourses] = useState<string[]>([]);
  const [teacherCourses, setTeacherCourses] = useState<TeacherCourse[]>([]);
  const [teacherProfiles, setTeacherProfiles] = useState<TeacherProfile[]>([]);
  const [availabilityDialog, setAvailabilityDialog] = useState<{ open: boolean; userId: string; userName: string }>({ open: false, userId: '', userName: '' });
  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; userId: string; userName: string }>({ open: false, userId: '', userName: '' });
  const [assignChildrenDialog, setAssignChildrenDialog] = useState<{ open: boolean; parentId: string; parentName: string }>({ open: false, parentId: '', parentName: '' });
  const [selectedChildrenToAssign, setSelectedChildrenToAssign] = useState<string[]>([]);
  const [assignSearch, setAssignSearch] = useState('');
  // Secondi genitori (student_guardians, migrazione 0077): profiles.parent_id è il principale
  const [guardianLinks, setGuardianLinks] = useState<GuardianLink[]>([]);
  const pauses = useSubscriptionPauses();
  const [pauseStudent, setPauseStudent] = useState<Profile | null>(null);
  const [balanceDialog, setBalanceDialog] = useState<{ open: boolean; userId: string; userName: string; balance: number }>({ open: false, userId: '', userName: '', balance: 0 });
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createForm, setCreateForm] = useState<{
    // parent_only: genitore senza figlio, da collegare poi ai figli (anche già assegnati)
    role: 'parent' | 'parent_only' | 'teacher';
    fullName: string;
    email: string;
    password: string;
    childName: string;
    childUsername: string;
    courseId: string;
    // Saldo lezioni iniziale del figlio: obbligatorio, anche 0
    lessonBalance: string;
  }>({ role: 'parent', fullName: '', email: '', password: '', childName: '', childUsername: '', courseId: 'none', lessonBalance: '' });
  // Dal CRM, secondo genitore: dopo la creazione propone i figli del primo
  const [linkChildrenOf, setLinkChildrenOf] = useState<string | null>(null);
  const [creatingUser, setCreatingUser] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [sendWelcome, setSendWelcome] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [mfaStatus, setMfaStatus] = useState<Map<string, MfaUserStatus>>(new Map());
  const [backgroundChecks, setBackgroundChecks] = useState<Map<string, BackgroundCheck>>(new Map());
  const [checkDialogTeacher, setCheckDialogTeacher] = useState<{ id: string; name: string } | null>(null);
  const [mfaDialogUser, setMfaDialogUser] = useState<{ id: string; name: string; email?: string | null } | null>(null);
  // Secondo link lezione dei singoli studenti (0085)
  const [extraLinks, setExtraLinks] = useState<Map<string, ExtraMeetingLink>>(new Map());
  const loadExtraLinks = async () => {
    const links = await fetchExtraMeetingLinks();
    setExtraLinks(new Map(links.map((l) => [l.student_id, l])));
  };
  const [loginLocks, setLoginLocks] = useState<Map<string, LoginLock>>(new Map());

  // Precompilazione dalla scheda lead del CRM (?create=1&email=..&name=..&course=..)
  useEffect(() => {
    if (searchParams.get('create') !== '1') return;
    if (courses.length === 0) return; // attende i corsi per abbinare l'interesse
    const email = searchParams.get('email') ?? '';
    const name = searchParams.get('name') ?? '';
    const parentOnly = searchParams.get('role') === 'parent_only';
    const course = (searchParams.get('course') ?? '').trim().toLowerCase();
    const matched = course
      ? courses.find(c => c.title.trim().toLowerCase() === course) ||
        courses.find(c => course.includes(c.title.trim().toLowerCase()) || c.title.trim().toLowerCase().includes(course))
      : undefined;
    setCreateForm(prev => ({
      ...prev,
      role: parentOnly ? 'parent_only' : 'parent',
      fullName: name,
      email,
      courseId: matched ? matched.id : 'none',
    }));
    setLinkChildrenOf(parentOnly ? searchParams.get('children_of') : null);
    setCreateDialogOpen(true);
    const next = new URLSearchParams(searchParams);
    ['create', 'email', 'name', 'course', 'role', 'children_of'].forEach(k => next.delete(k));
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, courses]);

  const generatePassword = () => {
    const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*?';
    let pwd = '';
    for (let i = 0; i < 14; i++) pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    setCreateForm(prev => ({ ...prev, password: pwd }));
  };


  const handleCreateUser = async () => {
    const { role, fullName, email, password, childName, childUsername, courseId, lessonBalance } = createForm;
    if (!fullName.trim() || !email.trim() || !password) {
      toast({ variant: 'destructive', title: 'Campi mancanti', description: 'Compila nome, email e password.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast({ variant: 'destructive', title: 'Email non valida', description: 'Inserisci una email valida.' });
      return;
    }
    if (password.length < 6) {
      toast({ variant: 'destructive', title: 'Password troppo corta', description: 'Almeno 6 caratteri.' });
      return;
    }
    let sanitizedChildUsername = '';
    let initialLessons = 0;
    if (role === 'parent') {
      if (!childName.trim() || !childUsername.trim()) {
        toast({ variant: 'destructive', title: 'Dati figlio mancanti', description: 'Inserisci nome e username del figlio.' });
        return;
      }
      initialLessons = Number(lessonBalance.trim());
      if (lessonBalance.trim() === '' || !Number.isInteger(initialLessons) || initialLessons < 0 || initialLessons > 500) {
        toast({ variant: 'destructive', title: 'Lezioni da attribuire', description: 'Indica quante lezioni ha il figlio (da 0 a 500).' });
        return;
      }
      // Auto-sanitize: lowercase + replace spaces and invalid chars with underscores
      sanitizedChildUsername = childUsername
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');
      if (!sanitizedChildUsername) {
        toast({ variant: 'destructive', title: 'Username non valido', description: 'Lo username deve contenere almeno una lettera o un numero.' });
        return;
      }
    }
    setCreatingUser(true);
    try {
      const body: Record<string, string | number | undefined> = {
        role: role === 'parent_only' ? 'parent' : role,
        email: email.trim().toLowerCase(),
        password,
        fullName: fullName.trim(),
      };
      if (role === 'parent') {
        body.childName = childName.trim();
        body.childUsername = sanitizedChildUsername;
        body.courseId = courseId !== 'none' ? courseId : undefined;
        body.lessonBalance = initialLessons;
      }
      const { data, error } = await supabase.functions.invoke('admin-create-user', { body });
      if (error || data?.error) {
        // Read the real message from the edge function response (non-2xx responses land in error.context)
        let description = data?.error as string | undefined;
        if (!description && error) {
          const ctx = (error as { context?: Response }).context;
          if (ctx && typeof ctx.json === 'function') {
            try {
              const payload = await ctx.clone().json();
              if (payload?.error) description = payload.error as string;
            } catch { /* ignore parse errors */ }
          }
          if (!description) description = error.message;
        }
        toast({ variant: 'destructive', title: 'Errore', description: description || "Impossibile creare l'account" });
        return;
      }

      toast({
        title: 'Account creato!',
        description: role === 'parent' ? 'Genitore + figlio creati con successo.'
          : role === 'parent_only' ? 'Genitore creato: ora scegli i suoi figli.'
          : 'Insegnante creato con successo.',
      });
      setCreateDialogOpen(false);
      setCreateForm({ role: 'parent', fullName: '', email: '', password: '', childName: '', childUsername: '', courseId: 'none', lessonBalance: '' });
      // fetchData mostra lo spinner a pagina intera: il dialog dei figli si apre dopo
      await fetchData();
      if (role === 'parent_only' && data?.userId) {
        const preselect = linkChildrenOf ? await fetchChildrenOf(linkChildrenOf) : [];
        setAssignSearch('');
        setSelectedChildrenToAssign(preselect);
        setAssignChildrenDialog({ open: true, parentId: data.userId as string, parentName: fullName.trim() });
      }
      setLinkChildrenOf(null);
    } catch (e) {
      toast({ variant: 'destructive', title: 'Errore', description: 'Si è verificato un errore.' });
    } finally {
      setCreatingUser(false);
    }
  };

  const { user, isAdmin, isLoading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { startImpersonation } = useImpersonation();

  const handleImpersonate = (profile: Profile) => {
    let role: ImpersonatedRole;
    if (profile.isTeacher) {
      role = 'teacher';
    } else if (profile.role === 'parent') {
      role = 'parent';
    } else {
      role = 'student';
    }

    startImpersonation({
      id: profile.id,
      fullName: profile.full_name,
      role,
      email: profile.email
    });

    // Navigate based on role
    if (role === 'teacher') {
      navigate('/insegnante');
    } else {
      navigate('/area-riservata');
    }

    toast({
      title: 'Impersonazione attiva',
      description: `Stai visualizzando come ${profile.full_name} (${role})`
    });
  };

  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      navigate('/admin/login');
    }
  }, [user, isAdmin, authLoading, navigate]);

  useEffect(() => {
    if (user && isAdmin) {
      fetchData();
      loadExtraLinks();
    }
  }, [user, isAdmin]);

  const fetchData = async () => {
    setIsLoading(true);
    
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (profilesError) {
      toast({ title: 'Errore', description: 'Impossibile caricare i profili', variant: 'destructive' });
      setIsLoading(false);
      return;
    }

    const { data: rolesData } = await supabase
      .from('user_roles')
      .select('user_id, role');

    const adminIds = new Set(rolesData?.filter(r => r.role === 'admin').map(r => r.user_id) || []);
    const teacherIds = new Set(rolesData?.filter(r => r.role === 'teacher').map(r => r.user_id) || []);
    const parentRoleIds = new Set(rolesData?.filter(r => r.role === 'user').map(r => r.user_id) || []);

    const { data: coursesData } = await supabase
      .from('courses')
      .select('id, title, emoji');

    const { data: enrollmentsData } = await supabase
      .from('enrollments')
      .select('id, course_id, student_id, status');

    // Fetch teacher courses
    const { data: teacherCoursesData } = await supabase
      .from('teacher_courses')
      .select('teacher_id, course_id');

    setTeacherCourses(teacherCoursesData || []);

    // Fetch teacher profiles (with availability)
    const { data: teacherProfilesData } = await supabase
      .from('teacher_profiles')
      .select('user_id, phone, availability');

    setTeacherProfiles((teacherProfilesData || []).map(tp => ({
      ...tp,
      availability: Array.isArray(tp.availability) ? tp.availability as unknown as AvailabilitySlot[] : []
    })));

    const enrichedProfiles = (profilesData || []).map(p => ({
      ...p,
      isAdmin: adminIds.has(p.id),
      isTeacher: teacherIds.has(p.id),
      isParentRole: parentRoleIds.has(p.id),
      teacherCourses: (teacherCoursesData || []).filter(tc => tc.teacher_id === p.id).map(tc => tc.course_id)
    })) as Profile[];

    setProfiles(enrichedProfiles);
    setGuardianLinks(await fetchGuardianLinks(supabase));
    setCourses(coursesData || []);
    setEnrollments(enrollmentsData || []);
    setMfaStatus(await fetchMfaOverview());
    setLoginLocks(await fetchLoginLocks());
    setBackgroundChecks(await fetchBackgroundChecks());
    setIsLoading(false);
  };

  const refreshMfaStatus = async () => setMfaStatus(await fetchMfaOverview());
  const pendingMfaRequests = profiles.filter(p => mfaStatus.get(p.id)?.pendingRequestId);

  const lockedProfiles = profiles.filter(p => loginLocks.has(p.id));
  const handleUnlocked = (userId: string) =>
    setLoginLocks(prev => {
      const next = new Map(prev);
      next.delete(userId);
      return next;
    });

  const refreshBackgroundChecks = async () => setBackgroundChecks(await fetchBackgroundChecks());
  // Insegnanti senza certificato del casellario verificato, scaduto o in scadenza
  const teachersNeedingCheck = profiles
    .filter(p => p.isTeacher)
    .map(p => ({ profile: p, status: backgroundCheckStatus(backgroundChecks.get(p.id)) }))
    .filter(t => t.status !== 'ok');

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login');
  };

  // Filter profiles based on search and role filter
  const [filterCourse, setFilterCourse] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'enrolled' | 'no_enrollment'>('all');

  const matchesText = (p: Profile, text: string) => {
    const query = text.trim().toLowerCase();
    return p.full_name.toLowerCase().includes(query) ||
      (p.username && p.username.toLowerCase().includes(query)) ||
      (p.email && p.email.toLowerCase().includes(query));
  };

  const matchesSearchQuery = (p: Profile) => searchQuery === '' || matchesText(p, searchQuery);

  const matchesCourseFilter = (p: Profile) => {
    if (filterCourse === 'all') return true;
    return enrollments.some(e => e.student_id === p.id && e.course_id === filterCourse);
  };

  const matchesStatusFilter = (p: Profile) => {
    if (filterStatus === 'all') return true;
    const hasEnrollment = enrollments.some(e => e.student_id === p.id);
    return filterStatus === 'enrolled' ? hasEnrollment : !hasEnrollment;
  };

  // Figli del primo genitore (o l'alunno stesso, se il lead del CRM è collegato all'alunno)
  const fetchChildrenOf = async (profileId: string) => {
    const ids = await fetchChildIds(supabase, profileId);
    if (ids.length > 0) return ids;
    const { data } = await supabase.from('profiles').select('id').eq('id', profileId).eq('role', 'student').maybeSingle();
    return data ? [data.id] : [];
  };

  const guardiansOf = (studentId: string) =>
    guardianLinks.filter(l => l.student_id === studentId).map(l => l.guardian_id);

  const isChildOf = (student: Profile, parentId: string) =>
    student.parent_id === parentId || guardianLinks.some(l => l.guardian_id === parentId && l.student_id === student.id);

  // Gli altri genitori dell'alunno, visti dalla famiglia di parentId
  const otherParentNames = (student: Profile, parentId: string) =>
    [student.parent_id, ...guardiansOf(student.id)]
      .filter((id): id is string => !!id && id !== parentId)
      .map(id => profiles.find(p => p.id === id)?.full_name)
      .filter((name): name is string => !!name);

  const groupedUsers = () => {
    const groups: { parent: Profile | null; children: Profile[] }[] = [];
    
    // Get all parents
    const allParents = profiles.filter(p => p.role === 'parent');
    // Get all students
    const allStudents = profiles.filter(p => p.role === 'student');
    
    // Helper to check if profile matches special role filter
    const matchesSpecialRoleFilter = (p: Profile) => {
      if (filterRole === 'admin') return p.isAdmin;
      if (filterRole === 'teacher') return p.isTeacher;
      if (filterRole === 'parentRole') return p.isParentRole;
      return true;
    };
    
    // For each parent, get their children
    allParents.forEach(parent => {
      const children = allStudents.filter(s => isChildOf(s, parent.id));
      
      // Check if parent matches filter
      const parentMatchesSearch = matchesSearchQuery(parent);
      const parentMatchesBasicRole = filterRole === 'all' || filterRole === 'parent';
      const parentMatchesSpecialRole = filterRole === 'admin' || filterRole === 'teacher' || filterRole === 'parentRole';
      const parentMatchesRole = parentMatchesBasicRole || (parentMatchesSpecialRole && matchesSpecialRoleFilter(parent));
      const parentMatchesCourse = matchesCourseFilter(parent);
      const parentMatchesStatus = matchesStatusFilter(parent);
      
      // Check if any child matches filter
      const matchingChildren = children.filter(c => {
        const childMatchesSearch = matchesSearchQuery(c);
        const childMatchesBasicRole = filterRole === 'all' || filterRole === 'student';
        const childMatchesSpecialRole = (filterRole === 'admin' || filterRole === 'teacher' || filterRole === 'parentRole') && matchesSpecialRoleFilter(c);
        const childMatchesCourse = matchesCourseFilter(c);
        const childMatchesStatus = matchesStatusFilter(c);
        return childMatchesSearch && (childMatchesBasicRole || childMatchesSpecialRole) && childMatchesCourse && childMatchesStatus;
      });
      
      // Include parent if:
      // 1. Parent matches search and role filter, OR
      // 2. Any child matches search and we're not filtering only parents
      const shouldIncludeParent = (parentMatchesSearch && parentMatchesRole && parentMatchesCourse && parentMatchesStatus) || 
        (matchingChildren.length > 0 && filterRole !== 'parent' && !parentMatchesSpecialRole);
      
      if (shouldIncludeParent) {
        // If searching, only show matching children. Otherwise show all children.
        const childrenToShow = searchQuery === '' && filterRole === 'all' && filterCourse === 'all' && filterStatus === 'all'
          ? children 
          : matchingChildren.length > 0 ? matchingChildren : (parentMatchesSearch ? children : []);
        groups.push({ parent, children: childrenToShow });
      }
    });
    
    // Orphan students (no parent)
    if (filterRole !== 'parent' && filterRole !== 'admin' && filterRole !== 'teacher' && filterRole !== 'parentRole') {
      const orphanStudents = allStudents.filter(s => {
        if (s.parent_id || guardiansOf(s.id).length > 0) return false;
        return matchesSearchQuery(s) && matchesCourseFilter(s) && matchesStatusFilter(s);
      });
      if (orphanStudents.length > 0) {
        groups.push({ parent: null, children: orphanStudents });
      }
    } else if (filterRole === 'admin' || filterRole === 'teacher' || filterRole === 'parentRole') {
      const orphanStudentsWithRole = allStudents.filter(s => {
        if (s.parent_id || guardiansOf(s.id).length > 0) return false;
        return matchesSearchQuery(s) && matchesSpecialRoleFilter(s) && matchesCourseFilter(s) && matchesStatusFilter(s);
      });
      if (orphanStudentsWithRole.length > 0) {
        groups.push({ parent: null, children: orphanStudentsWithRole });
      }
    }
    
    return groups;
  };

  const toggleFamily = (parentId: string) => {
    const newExpanded = new Set(expandedFamilies);
    if (newExpanded.has(parentId)) {
      newExpanded.delete(parentId);
    } else {
      newExpanded.add(parentId);
    }
    setExpandedFamilies(newExpanded);
  };

  const openPasswordDialog = (userId: string, userName: string) => {
    setNewPassword('');
    setPasswordDialog({ open: true, userId, userName });
  };

  const handleSetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast({ title: 'Errore', description: 'La password deve avere almeno 6 caratteri', variant: 'destructive' });
      return;
    }

    setIsSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-set-password', {
        body: { userId: passwordDialog.userId, newPassword }
      });

      if (error || data?.error) {
        // Le risposte 4xx (es. regole password studente) arrivano in error.context
        let message = data?.error as string | undefined;
        const ctx = (error as { context?: Response } | null)?.context;
        if (!message && ctx && typeof ctx.json === 'function') {
          try { message = (await ctx.clone().json())?.error; } catch { /* corpo non leggibile */ }
        }
        throw new Error(message || error?.message || 'Impossibile aggiornare la password');
      }

      toast({ title: 'Successo', description: 'Password aggiornata' });
      setPasswordDialog({ open: false, userId: '', userName: '' });
      fetchData(); // Refresh to show updated password
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile aggiornare la password', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const openCourseDialog = (userId: string, userName: string) => {
    const userEnrollments = enrollments.filter(e => e.student_id === userId);
    setSelectedCourses(userEnrollments.map(e => e.course_id));
    setCourseDialog({ open: true, userId, userName });
  };

  const handleSaveCourses = async () => {
    setIsSaving(true);
    try {
      const currentEnrollments = enrollments.filter(e => e.student_id === courseDialog.userId);
      const currentCourseIds = currentEnrollments.map(e => e.course_id);
      
      const toAdd = selectedCourses.filter(c => !currentCourseIds.includes(c));
      const toRemove = currentCourseIds.filter(c => !selectedCourses.includes(c));

      if (toRemove.length > 0) {
        const { error } = await supabase
          .from('enrollments')
          .delete()
          .eq('student_id', courseDialog.userId)
          .in('course_id', toRemove);
        if (error) throw error;
      }

      if (toAdd.length > 0) {
        const { error } = await supabase
          .from('enrollments')
          .insert(toAdd.map(courseId => ({
            student_id: courseDialog.userId,
            course_id: courseId,
            status: 'active'
          })));
        if (error) throw error;
      }

      toast({ title: 'Successo', description: 'Corsi aggiornati' });
      setCourseDialog({ open: false, userId: '', userName: '' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile aggiornare i corsi', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const updateProfileRole = async (profileId: string, newRole: 'student' | 'parent') => {
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', profileId);

    if (error) {
      toast({ title: 'Errore', description: 'Impossibile aggiornare il ruolo', variant: 'destructive' });
    } else {
      setProfiles(profiles.map(p => p.id === profileId ? { ...p, role: newRole } : p));
      toast({ title: 'Successo', description: 'Ruolo aggiornato' });
    }
  };

  const toggleTeacherRole = async (userId: string, currentlyTeacher: boolean) => {
    try {
      if (currentlyTeacher) {
        const { error } = await supabase.functions.invoke('admin-toggle-role', {
          body: { userId, action: 'remove', role: 'teacher' }
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.functions.invoke('admin-toggle-role', {
          body: { userId, action: 'add', role: 'teacher' }
        });
        if (error) throw error;
      }

      setProfiles(profiles.map(p => p.id === userId ? { ...p, isTeacher: !currentlyTeacher } : p));
      toast({ title: 'Successo', description: currentlyTeacher ? 'Ruolo insegnante rimosso' : 'Ruolo insegnante assegnato' });
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile modificare il ruolo insegnante', variant: 'destructive' });
    }
  };

  const toggleParentRole = async (userId: string, currentlyParent: boolean) => {
    try {
      if (currentlyParent) {
        const { error } = await supabase.functions.invoke('admin-toggle-role', {
          body: { userId, action: 'remove', role: 'user' }
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.functions.invoke('admin-toggle-role', {
          body: { userId, action: 'add', role: 'user' }
        });
        if (error) throw error;
      }

      setProfiles(profiles.map(p => p.id === userId ? { ...p, isParentRole: !currentlyParent } : p));
      toast({ title: 'Successo', description: currentlyParent ? 'Ruolo genitore rimosso' : 'Ruolo genitore assegnato' });
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile modificare il ruolo genitore', variant: 'destructive' });
    }
  };

  const openAssignChildrenDialog = (parentId: string, parentName: string) => {
    // Figli attuali: come genitore principale o come secondo genitore
    const currentChildren = profiles.filter(p => p.role === 'student' && isChildOf(p, parentId)).map(p => p.id);
    setSelectedChildrenToAssign(currentChildren);
    setAssignSearch('');
    setAssignChildrenDialog({ open: true, parentId, parentName });
  };

  // Tutti gli alunni, anche quelli che hanno già un genitore (questo diventa il secondo):
  // prima i figli attuali, poi chi non ha genitori, poi gli altri
  const getAvailableChildrenForAssignment = () => {
    const parentId = assignChildrenDialog.parentId;
    const rank = (p: Profile) => isChildOf(p, parentId) ? 0 : (!p.parent_id && guardiansOf(p.id).length === 0) ? 1 : 2;
    return profiles
      .filter(p => p.role === 'student' && p.id !== parentId && (assignSearch.trim() === '' || matchesText(p, assignSearch)))
      .sort((a, b) => rank(a) - rank(b) || a.full_name.localeCompare(b.full_name));
  };

  const handleSaveChildrenAssignment = async () => {
    setIsSaving(true);
    try {
      await saveParentChildren(supabase, assignChildrenDialog.parentId, selectedChildrenToAssign);

      toast({ title: 'Successo', description: 'Figli aggiornati' });
      setAssignChildrenDialog({ open: false, parentId: '', parentName: '' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile aggiornare i figli', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const getUserEnrollments = (userId: string) => {
    return enrollments
      .filter(e => e.student_id === userId)
      .map(e => courses.find(c => c.id === e.course_id))
      .filter(Boolean) as Course[];
  };

  const getTeacherCourses = (userId: string) => {
    return teacherCourses
      .filter(tc => tc.teacher_id === userId)
      .map(tc => courses.find(c => c.id === tc.course_id))
      .filter(Boolean) as Course[];
  };

  const openTeacherCourseDialog = (userId: string, userName: string) => {
    const userTeacherCourses = teacherCourses.filter(tc => tc.teacher_id === userId);
    setSelectedTeacherCourses(userTeacherCourses.map(tc => tc.course_id));
    setTeacherCourseDialog({ open: true, userId, userName });
  };

  const handleSaveTeacherCourses = async () => {
    setIsSaving(true);
    try {
      const currentTeacherCourses = teacherCourses.filter(tc => tc.teacher_id === teacherCourseDialog.userId);
      const currentCourseIds = currentTeacherCourses.map(tc => tc.course_id);
      
      const toAdd = selectedTeacherCourses.filter(c => !currentCourseIds.includes(c));
      const toRemove = currentCourseIds.filter(c => !selectedTeacherCourses.includes(c));

      if (toRemove.length > 0) {
        const { error } = await supabase
          .from('teacher_courses')
          .delete()
          .eq('teacher_id', teacherCourseDialog.userId)
          .in('course_id', toRemove);
        if (error) throw error;
      }

      if (toAdd.length > 0) {
        const { error } = await supabase
          .from('teacher_courses')
          .insert(toAdd.map(courseId => ({
            teacher_id: teacherCourseDialog.userId,
            course_id: courseId,
          })));
        if (error) throw error;
      }

      toast({ title: 'Successo', description: 'Corsi insegnante aggiornati' });
      setTeacherCourseDialog({ open: false, userId: '', userName: '' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile aggiornare i corsi', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const DAYS_OF_WEEK = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];

  const openAvailabilityDialog = (userId: string, userName: string) => {
    const teacherProfile = teacherProfiles.find(tp => tp.user_id === userId);
    setAvailabilitySlots(teacherProfile?.availability || []);
    setAvailabilityDialog({ open: true, userId, userName });
  };

  const addAvailabilitySlot = () => {
    setAvailabilitySlots([...availabilitySlots, { day: 'Lunedì', startTime: '09:00', endTime: '18:00' }]);
  };

  const removeAvailabilitySlot = (index: number) => {
    setAvailabilitySlots(availabilitySlots.filter((_, i) => i !== index));
  };

  const updateAvailabilitySlot = (index: number, field: keyof AvailabilitySlot, value: string) => {
    const updated = [...availabilitySlots];
    updated[index] = { ...updated[index], [field]: value };
    setAvailabilitySlots(updated);
  };

  const handleSaveAvailability = async () => {
    setIsSaving(true);
    try {
      const existingProfile = teacherProfiles.find(tp => tp.user_id === availabilityDialog.userId);
      
      if (existingProfile) {
        const { error } = await supabase
          .from('teacher_profiles')
          .update({ availability: availabilitySlots as unknown as any })
          .eq('user_id', availabilityDialog.userId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('teacher_profiles')
          .insert([{ user_id: availabilityDialog.userId, availability: availabilitySlots as unknown as any }]);
        if (error) throw error;
      }

      toast({ title: 'Successo', description: 'Disponibilità aggiornata' });
      setAvailabilityDialog({ open: false, userId: '', userName: '' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile aggiornare la disponibilità', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const getTeacherAvailability = (userId: string) => {
    const profile = teacherProfiles.find(tp => tp.user_id === userId);
    return profile?.availability || [];
  };

  const openEditChildDialog = (child: Profile) => {
    setEditingChild({
      id: child.id,
      username: child.username || '',
    });
  };

  const handleSaveChildCredentials = async () => {
    if (!editingChild) return;
    
    setIsSaving(true);
    try {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          username: editingChild.username,
        })
        .eq('id', editingChild.id);

      if (profileError) throw profileError;

      toast({ title: 'Successo', description: 'Username aggiornato' });
      setEditingChild(null);
      fetchData();
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile aggiornare le credenziali', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAdminRole = async (userId: string, currentlyAdmin: boolean) => {
    try {
      if (currentlyAdmin) {
        const { error } = await supabase.functions.invoke('admin-toggle-role', {
          body: { userId, action: 'remove', role: 'admin' }
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.functions.invoke('admin-toggle-role', {
          body: { userId, action: 'add', role: 'admin' }
        });
        if (error) throw error;
      }

      setProfiles(profiles.map(p => p.id === userId ? { ...p, isAdmin: !currentlyAdmin } : p));
      toast({ title: 'Successo', description: currentlyAdmin ? 'Ruolo admin rimosso' : 'Ruolo admin assegnato' });
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile modificare il ruolo admin', variant: 'destructive' });
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteDialog.userId) return;
    
    setIsSaving(true);
    try {
      // Account nel Cestino (migrazione 0076): login bloccato, profilo e dati
      // collegati (con i figli di un genitore) ripristinabili per 30 giorni
      const { data, error } = await supabase.functions.invoke('admin-set-password', {
        body: { userId: deleteDialog.userId, action: 'delete' }
      });

      if (error) {
        // Con le risposte 4xx/5xx il messaggio della funzione è nel corpo
        const payload = 'context' in error
          ? await (error.context as Response).clone().json().catch(() => null)
          : null;
        throw new Error(payload?.error || error.message);
      }
      if (data?.error) throw new Error(data.error);

      toast({ title: 'Utente eliminato', description: TRASH_RECOVERY_HINT });
      setDeleteDialog({ open: false, userId: '', userName: '' });
      fetchData();
    } catch (error: any) {
      toast({ title: 'Errore', description: error.message || 'Impossibile eliminare l\'utente', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) return null;

  const groups = groupedUsers();

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <AdminHeader />

      {/* Navigation */}
      <AdminNav />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
         <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Gestione Utenti</h1>
            <p className="text-muted-foreground mt-1">
              {profiles.length} utenti registrati
              {(filterRole !== 'all' || filterCourse !== 'all' || filterStatus !== 'all' || searchQuery) && 
                ` • ${groups.reduce((acc, g) => acc + (g.parent ? 1 : 0) + g.children.length, 0)} risultati`
              }
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CsvMenu
              onExport={async () => downloadCsv(`studenti-${todayStamp()}.csv`, studentsToCsv(await loadStudentsCsvContext()))}
              onImport={() => setImportOpen(true)}
              onTemplate={() => downloadCsv('modello-studenti.csv', studentsTemplateCsv(courses[0]?.title))}
            />
            <Button onClick={() => setCreateDialogOpen(true)} className="gap-2">
              <UserPlus className="w-4 h-4" />
              Crea utente
            </Button>
          </div>
        </div>

        <CsvImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          title="Importa studenti"
          description="Una riga per studente. Gli username già presenti vengono aggiornati; quelli nuovi vengono creati sotto il genitore con quell'email, o insieme a un genitore nuovo. Iscrizioni e collegamenti non vengono mai tolti."
          columns={STUDENT_COLUMNS}
          plan={async (rows) => planStudents(rows, await loadStudentsCsvContext())}
          apply={(rows, onProgress) => applyStudents(rows, { sendWelcome }, onProgress)}
          onImported={fetchData}
          options={
            <div className="rounded-md border p-3 space-y-1">
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <Checkbox checked={sendWelcome} onCheckedChange={(v) => setSendWelcome(v === true)} className="mt-0.5" />
                <span>Invia l'email di benvenuto ai nuovi genitori, con il link per impostare la password (e l'invito a recensirci su Trustpilot)</span>
              </label>
              {!sendWelcome && (
                <p className="text-xs text-muted-foreground pl-6">Senza email, i nuovi genitori entrano con "Password dimenticata" dalla pagina di accesso.</p>
              )}
            </div>
          }
        />

        {teachersNeedingCheck.length > 0 && (
          <div className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4">
            <p className="flex items-center gap-2 font-medium">
              <FileCheck2 className="w-4 h-4 text-red-500" />
              Certificato del casellario da verificare (D.Lgs. 39/2014)
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Obbligatorio per chi lavora a contatto con minori, collaboratori compresi.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {teachersNeedingCheck.map(({ profile: p, status }) => (
                <Button
                  key={p.id}
                  variant="outline"
                  size="sm"
                  onClick={() => setCheckDialogTeacher({ id: p.id, name: p.full_name })}
                >
                  {p.full_name}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {status === 'missing' ? 'mancante' : status === 'expired' ? 'scaduto' : 'in scadenza'}
                  </span>
                </Button>
              ))}
            </div>
          </div>
        )}

        {lockedProfiles.length > 0 && (
          <div className="mb-6 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
            <p className="flex items-center gap-2 font-medium">
              <Lock className="w-4 h-4 text-destructive" />
              Account bloccati per troppi tentativi di accesso
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Si sbloccano da soli dopo 15 minuti, oppure subito con "Sblocca".
            </p>
            <div className="mt-2 flex flex-col gap-2">
              {lockedProfiles.map(p => (
                <div key={p.id} className="flex items-center gap-2 flex-wrap text-sm">
                  <span className="font-medium">{p.full_name}</span>
                  <span className="text-muted-foreground">
                    {p.role === 'student' ? (p.username ? `alunno · ${p.username}` : 'alunno') : p.email}
                  </span>
                  <LoginLockBadge lock={loginLocks.get(p.id)} userName={p.full_name} onUnlocked={handleUnlocked} />
                </div>
              ))}
            </div>
          </div>
        )}

        {pendingMfaRequests.length > 0 && (
          <div className="mb-6 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4">
            <p className="flex items-center gap-2 font-medium">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              Richieste di reset della verifica in due passaggi
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {pendingMfaRequests.map(p => (
                <Button
                  key={p.id}
                  variant="outline"
                  size="sm"
                  onClick={() => setMfaDialogUser({ id: p.id, name: p.full_name, email: p.email })}
                >
                  {p.full_name}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Search and Filter */}
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cerca per nome, username o email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="grid grid-cols-1 sm:flex sm:flex-row gap-2 sm:gap-4">
              <Select value={filterRole} onValueChange={(v) => setFilterRole(v as 'all' | 'parent' | 'student' | 'admin' | 'teacher' | 'parentRole')}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filtra per ruolo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti i ruoli</SelectItem>
                  <SelectItem value="parent">Genitori</SelectItem>
                  <SelectItem value="student">Studenti</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="teacher">Insegnanti</SelectItem>
                  <SelectItem value="parentRole">Ruolo Genitore</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterCourse} onValueChange={setFilterCourse}>
                <SelectTrigger className="w-full sm:w-52">
                  <SelectValue placeholder="Filtra per corso" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti i corsi</SelectItem>
                  {courses.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.emoji} {c.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as 'all' | 'enrolled' | 'no_enrollment')}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Stato iscrizione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti gli stati</SelectItem>
                  <SelectItem value="enrolled">Iscritti a corsi</SelectItem>
                  <SelectItem value="no_enrollment">Senza iscrizioni</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {(filterRole !== 'all' || filterCourse !== 'all' || filterStatus !== 'all' || searchQuery) && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">Filtri attivi:</span>
              {searchQuery && (
                <Badge variant="secondary" className="cursor-pointer" onClick={() => setSearchQuery('')}>
                  Ricerca: "{searchQuery}" ✕
                </Badge>
              )}
              {filterRole !== 'all' && (
                <Badge variant="secondary" className="cursor-pointer" onClick={() => setFilterRole('all')}>
                  Ruolo: {filterRole === 'parent' ? 'Genitori' : filterRole === 'student' ? 'Studenti' : filterRole === 'admin' ? 'Admin' : filterRole === 'teacher' ? 'Insegnanti' : 'Ruolo Genitore'} ✕
                </Badge>
              )}
              {filterCourse !== 'all' && (
                <Badge variant="secondary" className="cursor-pointer" onClick={() => setFilterCourse('all')}>
                  Corso: {courses.find(c => c.id === filterCourse)?.title} ✕
                </Badge>
              )}
              {filterStatus !== 'all' && (
                <Badge variant="secondary" className="cursor-pointer" onClick={() => setFilterStatus('all')}>
                  {filterStatus === 'enrolled' ? 'Iscritti' : 'Senza iscrizioni'} ✕
                </Badge>
              )}
              <Button variant="ghost" size="sm" onClick={() => { setSearchQuery(''); setFilterRole('all'); setFilterCourse('all'); setFilterStatus('all'); }}>
                Resetta filtri
              </Button>
            </div>
          )}
        </div>

        {/* Users List */}
        <div className="space-y-4">
          {groups.length === 0 ? (
            <div className="tech-card p-12 text-center">
              <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nessun utente trovato</h3>
              <p className="text-muted-foreground">Prova a modificare i filtri di ricerca</p>
            </div>
          ) : (
            groups.map((group, idx) => {
              const familyId = group.parent?.id || `orphans-${idx}`;
              const isExpanded = expandedFamilies.has(familyId);
              const hasChildren = group.children.length > 0;

              return (
                <div key={familyId} className="tech-card overflow-hidden">
                  {/* Parent Row */}
                  {group.parent ? (
                    <Collapsible open={isExpanded} onOpenChange={() => toggleFamily(familyId)}>
                      <CollapsibleTrigger asChild>
                        <div className="p-4 cursor-pointer hover:bg-muted/50 transition-colors">
                          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                              {hasChildren ? (
                                isExpanded ? <ChevronDown className="w-5 h-5 text-muted-foreground flex-shrink-0" /> : <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                              ) : (
                                <div className="w-5" />
                              )}
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <User className="w-5 h-5 text-primary" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-semibold truncate">{group.parent.full_name}</h3>
                                  <Badge variant="secondary">Genitore</Badge>
                                  {group.parent.isAdmin && <Badge className="bg-amber-500 text-white">Admin</Badge>}
                                  {group.parent.isTeacher && <Badge className="bg-tech-teal text-white">Insegnante</Badge>}
                                  {group.parent.isParentRole && group.parent.role !== 'parent' && <Badge className="bg-purple-500 text-white">Ruolo Genitore</Badge>}
                                  {(mfaStatus.get(group.parent.id)?.verifiedFactors ?? 0) > 0 && (
                                    <Badge variant="outline" className="gap-1 border-green-600/40 text-green-700 dark:text-green-400">
                                      <ShieldCheck className="w-3 h-3" />2FA
                                    </Badge>
                                  )}
                                  {group.parent.isTeacher && (() => {
                                    const check = backgroundChecks.get(group.parent!.id);
                                    const status = backgroundCheckStatus(check);
                                    if (status === 'ok') return <Badge variant="outline" className="gap-1 border-green-600/40 text-green-700 dark:text-green-400"><FileCheck2 className="w-3 h-3" />Casellario fino al {formatItDate(check!.next_check_at)}</Badge>;
                                    if (status === 'expiring') return <Badge className="bg-amber-500 text-white">Casellario in scadenza {formatItDate(check!.next_check_at)}</Badge>;
                                    return <Badge variant="destructive">{status === 'missing' ? 'Casellario mancante' : 'Casellario scaduto'}</Badge>;
                                  })()}
                                  {mfaStatus.get(group.parent.id)?.pendingRequestId && (
                                    <Badge className="bg-amber-500 text-white">Reset 2FA richiesto</Badge>
                                  )}
                                  <LoginLockBadge lock={loginLocks.get(group.parent.id)} userName={group.parent.full_name} onUnlocked={handleUnlocked} />
                                </div>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                                  <span>{hasChildren ? `${group.children.length} ${group.children.length === 1 ? 'figlio' : 'figli'}` : 'Nessun figlio associato'}</span>
                                  {group.parent.email && (
                                    <>
                                      <span className="hidden sm:inline">•</span>
                                      <span className="text-xs">{group.parent.email}</span>
                                    </>
                                  )}
                                </div>
                                {group.parent.isTeacher && getTeacherCourses(group.parent.id).length > 0 && (
                                  <div className="flex items-center gap-1 flex-wrap mt-1">
                                    {getTeacherCourses(group.parent.id).map(course => (
                                      <Badge key={course.id} variant="outline" className="text-xs bg-tech-teal/10">
                                        {course.emoji} {course.title}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap lg:flex-shrink-0 lg:flex-nowrap">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      onClick={(e) => { 
                                        e.stopPropagation(); 
                                        handleImpersonate(group.parent!);
                                      }}
                                      className="text-primary hover:text-primary"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Impersona {group.parent!.full_name}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      onClick={(e) => { 
                                        e.stopPropagation(); 
                                        navigate(`/admin/commenti?parent_id=${group.parent!.id}&visibility=parent_only`); 
                                      }}
                                    >
                                      <MessageCircle className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Aggiungi commento</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); openPasswordDialog(group.parent!.id, group.parent!.full_name); }}>
                                      <Key className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Reset password</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              {group.parent.isTeacher && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={(e) => { e.stopPropagation(); setCheckDialogTeacher({ id: group.parent!.id, name: group.parent!.full_name }); }}
                                      >
                                        <FileCheck2 className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Certificato casellario</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                              {group.parent.id !== user?.id && ((mfaStatus.get(group.parent.id)?.verifiedFactors ?? 0) > 0 || mfaStatus.get(group.parent.id)?.pendingRequestId) && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={(e) => { e.stopPropagation(); setMfaDialogUser({ id: group.parent!.id, name: group.parent!.full_name, email: group.parent!.email }); }}
                                      >
                                        <ShieldAlert className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Reimposta 2FA</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant={group.parent.isTeacher ? "destructive" : "outline"} 
                                      size="sm"
                                      onClick={(e) => { e.stopPropagation(); toggleTeacherRole(group.parent!.id, group.parent!.isTeacher || false); }}
                                    >
                                      <GraduationCap className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{group.parent.isTeacher ? "Rimuovi ruolo insegnante" : "Rendi insegnante"}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant={group.parent.isAdmin ? "default" : "outline"} 
                                      size="sm"
                                      onClick={(e) => { e.stopPropagation(); toggleAdminRole(group.parent!.id, group.parent!.isAdmin || false); }}
                                      className={group.parent.isAdmin ? "bg-amber-500 hover:bg-amber-600" : ""}
                                    >
                                      <Shield className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{group.parent.isAdmin ? "Rimuovi ruolo admin" : "Rendi admin"}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant={group.parent.isParentRole ? "default" : "outline"} 
                                      size="sm"
                                      onClick={(e) => { e.stopPropagation(); toggleParentRole(group.parent!.id, group.parent!.isParentRole || false); }}
                                      className={group.parent.isParentRole ? "bg-purple-500 hover:bg-purple-600" : ""}
                                    >
                                      <Users2 className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>{group.parent.isParentRole ? "Rimuovi ruolo genitore" : "Rendi genitore"}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={(e) => { e.stopPropagation(); openAssignChildrenDialog(group.parent!.id, group.parent!.full_name); }}
                                    >
                                      <UserPlus className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Assegna figli</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              {group.parent.isTeacher && (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={(e) => { e.stopPropagation(); openTeacherCourseDialog(group.parent!.id, group.parent!.full_name); }}
                                  title="Assegna corsi all'insegnante"
                                >
                                  <BookOpen className="w-4 h-4 mr-1" />
                                  Corsi
                                </Button>
                              )}
                              {group.parent.isTeacher && (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={(e) => { e.stopPropagation(); openAvailabilityDialog(group.parent!.id, group.parent!.full_name); }}
                                  title="Gestisci disponibilità oraria"
                                >
                                  <Clock className="w-4 h-4 mr-1" />
                                  Orari
                                </Button>
                              )}
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="ghost" 
                                      size="sm"
                                      onClick={(e) => { e.stopPropagation(); setDeleteDialog({ open: true, userId: group.parent!.id, userName: group.parent!.full_name }); }}
                                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Elimina utente</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          </div>
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        {group.children.map(child => (
                          <div key={child.id} className="px-4 py-3 border-t bg-muted/20 ml-8">
                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className="w-8 h-8 rounded-full bg-tech-teal/20 flex items-center justify-center flex-shrink-0">
                                  <GraduationCap className="w-4 h-4 text-tech-teal" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="font-medium truncate">{child.full_name}</h4>
                                    <Badge variant="outline" className="text-xs">Studente</Badge>
                                    <Badge variant="secondary" className="text-xs">{child.total_points} punti</Badge>
                                    <LoginLockBadge lock={loginLocks.get(child.id)} userName={child.full_name} onUnlocked={handleUnlocked} />
                                    {group.parent && otherParentNames(child, group.parent.id).length > 0 && (
                                      <Badge variant="outline" className="text-xs gap-1 border-purple-500/40 text-purple-700 dark:text-purple-300">
                                        <Users2 className="w-3 h-3" />
                                        Anche figlio di {otherParentNames(child, group.parent.id).join(', ')}
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  <div className="flex items-center gap-4 mt-1 text-sm">
                                    {child.username && (
                                      <span className="text-muted-foreground">
                                        <span className="font-medium">Username:</span> {child.username}
                                      </span>
                                    )}
                                  </div>
                                  
                                  <div className="flex items-center gap-1 flex-wrap mt-1">
                                    {getUserEnrollments(child.id).map(course => (
                                      <Badge key={course.id} variant="secondary" className="text-xs">
                                        {course.emoji} {course.title}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 flex-wrap lg:flex-shrink-0 lg:flex-nowrap">
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button 
                                        variant="outline" 
                                        size="sm" 
                                        onClick={() => handleImpersonate(child)}
                                        className="text-primary hover:text-primary"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Impersona {child.full_name}</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button 
                                        variant="outline" 
                                        size="sm" 
                                        onClick={() => navigate(`/admin/commenti?student_id=${child.id}`)}
                                      >
                                        <MessageCircle className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Aggiungi commento</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                                <Button variant="outline" size="sm" onClick={() => openEditChildDialog(child)}>
                                  <Edit2 className="w-4 h-4 mr-1" />
                                  Modifica
                                </Button>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button variant="outline" size="sm" onClick={() => openPasswordDialog(child.id, child.full_name)}>
                                        <Key className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Nuova password studente</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                                <Button variant="outline" size="sm" onClick={() => openCourseDialog(child.id, child.full_name)}>
                                  <Plus className="w-4 h-4 mr-1" />
                                  Corsi
                                </Button>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button 
                                        variant="outline" 
                                        size="sm"
                                        onClick={() => setBalanceDialog({ open: true, userId: child.id, userName: child.full_name, balance: child.lesson_balance || 0 })}
                                      >
                                        <CreditCard className="w-4 h-4 mr-1" />
                                        {child.lesson_balance || 0}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Gestisci saldo lezioni</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                                <SubscriptionPauseButton pause={pauses.byStudent.get(child.id)} onClick={() => setPauseStudent(child)} />
                                <ExtraMeetingLinkButton studentId={child.id} studentName={child.full_name} link={extraLinks.get(child.id)} onSaved={loadExtraLinks} />
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={() => setDeleteDialog({ open: true, userId: child.id, userName: child.full_name })}
                                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Elimina studente</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                            </div>
                          </div>
                        ))}
                        {!hasChildren && (
                          <div className="px-4 py-3 border-t bg-muted/20 ml-8 text-sm text-muted-foreground">
                            Nessun figlio associato a questo genitore
                          </div>
                        )}
                      </CollapsibleContent>
                    </Collapsible>
                  ) : (
                    // Orphan students
                    <div>
                      <div className="p-4 bg-yellow-50 dark:bg-yellow-950/20 border-b">
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                          <User className="w-4 h-4" />
                          Studenti senza genitore associato
                        </p>
                      </div>
                      {group.children.map(child => (
                        <div key={child.id} className="px-4 py-3 border-t">
                          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="w-8 h-8 rounded-full bg-tech-teal/20 flex items-center justify-center flex-shrink-0">
                                <GraduationCap className="w-4 h-4 text-tech-teal" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-medium truncate">{child.full_name}</h4>
                                  <Badge variant="outline" className="text-xs">Studente</Badge>
                                  <Badge variant="secondary" className="text-xs">{child.total_points} punti</Badge>
                                  {child.isAdmin && <Badge className="bg-amber-500 text-xs">Admin</Badge>}
                                  <LoginLockBadge lock={loginLocks.get(child.id)} userName={child.full_name} onUnlocked={handleUnlocked} />
                                </div>
                                
                                <div className="flex items-center gap-4 mt-1 text-sm">
                                  {child.username && (
                                    <span className="text-muted-foreground">
                                      <span className="font-medium">Username:</span> {child.username}
                                    </span>
                                  )}
                                </div>
                                
                                <div className="flex items-center gap-1 flex-wrap mt-1">
                                  {getUserEnrollments(child.id).map(course => (
                                    <Badge key={course.id} variant="secondary" className="text-xs">
                                      {course.emoji} {course.title}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap lg:flex-shrink-0 lg:flex-nowrap">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      onClick={() => handleImpersonate(child)}
                                      className="text-primary hover:text-primary"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Impersona {child.full_name}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm" 
                                      onClick={() => navigate(`/admin/commenti?student_id=${child.id}`)}
                                    >
                                      <MessageCircle className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Aggiungi commento</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button variant="outline" size="sm" onClick={() => openPasswordDialog(child.id, child.full_name)}>
                                      <Key className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Nuova password studente</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <Select 
                                value={child.role} 
                                onValueChange={(v) => updateProfileRole(child.id, v as 'student' | 'parent')}
                              >
                                <SelectTrigger className="w-28 h-8 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="student">Studente</SelectItem>
                                  <SelectItem value="parent">Genitore</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button variant="outline" size="sm" onClick={() => openEditChildDialog(child)}>
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => openCourseDialog(child.id, child.full_name)}>
                                <Plus className="w-4 h-4 mr-1" />
                                Corsi
                              </Button>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => setBalanceDialog({ open: true, userId: child.id, userName: child.full_name, balance: child.lesson_balance || 0 })}
                                    >
                                      <CreditCard className="w-4 h-4 mr-1" />
                                      {child.lesson_balance || 0}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Gestisci saldo lezioni</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <SubscriptionPauseButton pause={pauses.byStudent.get(child.id)} onClick={() => setPauseStudent(child)} />
                              <ExtraMeetingLinkButton studentId={child.id} studentName={child.full_name} link={extraLinks.get(child.id)} onSaved={loadExtraLinks} />
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="ghost" 
                                      size="sm"
                                      onClick={() => setDeleteDialog({ open: true, userId: child.id, userName: child.full_name })}
                                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Elimina utente</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>

      {/* Password Dialog */}
      <Dialog open={passwordDialog.open} onOpenChange={(open) => !open && setPasswordDialog({ open: false, userId: '', userName: '' })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Imposta Password - {passwordDialog.userName}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <Label>Nuova Password</Label>
            <PasswordInput
              placeholder="Nuova password (min. 6 caratteri)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Questa password verrà applicata anche a tutti i figli associati a questo genitore.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordDialog({ open: false, userId: '', userName: '' })}>
              Annulla
            </Button>
            <Button onClick={handleSetPassword} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Imposta Password'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Course Assignment Dialog */}
      <Dialog open={courseDialog.open} onOpenChange={(open) => !open && setCourseDialog({ open: false, userId: '', userName: '' })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assegna Corsi - {courseDialog.userName}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-3">
            {courses.map(course => (
              <div key={course.id} className="flex items-center gap-3">
                <Checkbox
                  id={course.id}
                  checked={selectedCourses.includes(course.id)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedCourses([...selectedCourses, course.id]);
                    } else {
                      setSelectedCourses(selectedCourses.filter(c => c !== course.id));
                    }
                  }}
                />
                <label htmlFor={course.id} className="flex items-center gap-2 cursor-pointer">
                  <span>{course.emoji}</span>
                  <span>{course.title}</span>
                </label>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCourseDialog({ open: false, userId: '', userName: '' })}>
              Annulla
            </Button>
            <Button onClick={handleSaveCourses} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salva Corsi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Child Credentials Dialog */}
      <Dialog open={!!editingChild} onOpenChange={(open) => !open && setEditingChild(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Credenziali Studente</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-username">Nome Utente</Label>
              <Input
                id="edit-username"
                value={editingChild?.username || ''}
                onChange={(e) => setEditingChild(prev => prev ? { ...prev, username: e.target.value } : null)}
                placeholder="Username per il login"
              />
            </div>
            <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded">
              Lo studente ha una password sua, separata da quella del genitore. Per cambiarla usa il pulsante con la chiave sulla riga dello studente; il genitore può farlo anche dalla sua area riservata.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingChild(null)}>
              Annulla
            </Button>
            <Button onClick={handleSaveChildCredentials} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salva'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Teacher Course Assignment Dialog */}
      <Dialog open={teacherCourseDialog.open} onOpenChange={(open) => !open && setTeacherCourseDialog({ open: false, userId: '', userName: '' })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assegna Corsi Insegnante - {teacherCourseDialog.userName}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <p className="text-sm text-muted-foreground mb-4">
              Seleziona i corsi che questo insegnante è abilitato a insegnare.
            </p>
            {courses.map(course => (
              <div key={course.id} className="flex items-center gap-3">
                <Checkbox
                  id={`teacher-${course.id}`}
                  checked={selectedTeacherCourses.includes(course.id)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedTeacherCourses([...selectedTeacherCourses, course.id]);
                    } else {
                      setSelectedTeacherCourses(selectedTeacherCourses.filter(c => c !== course.id));
                    }
                  }}
                />
                <label htmlFor={`teacher-${course.id}`} className="flex items-center gap-2 cursor-pointer">
                  <span>{course.emoji}</span>
                  <span>{course.title}</span>
                </label>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTeacherCourseDialog({ open: false, userId: '', userName: '' })}>
              Annulla
            </Button>
            <Button onClick={handleSaveTeacherCourses} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salva Corsi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Teacher Availability Dialog */}
      <Dialog open={availabilityDialog.open} onOpenChange={(open) => !open && setAvailabilityDialog({ open: false, userId: '', userName: '' })}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Disponibilità Oraria - {availabilityDialog.userName}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto">
            <p className="text-sm text-muted-foreground">
              Configura gli orari in cui l'insegnante è disponibile per le lezioni.
            </p>
            
            {availabilitySlots.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground border-dashed border rounded-lg">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nessun orario configurato</p>
              </div>
            ) : (
              <div className="space-y-3">
                {availabilitySlots.map((slot, index) => (
                  <div key={index} className="flex items-center gap-2 p-3 border rounded-lg bg-muted/30">
                    <Select 
                      value={slot.day} 
                      onValueChange={(v) => updateAvailabilitySlot(index, 'day', v)}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DAYS_OF_WEEK.map(day => (
                          <SelectItem key={day} value={day}>{day}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="time"
                      value={slot.startTime}
                      onChange={(e) => updateAvailabilitySlot(index, 'startTime', e.target.value)}
                      className="w-28"
                    />
                    <span className="text-muted-foreground">-</span>
                    <Input
                      type="time"
                      value={slot.endTime}
                      onChange={(e) => updateAvailabilitySlot(index, 'endTime', e.target.value)}
                      className="w-28"
                    />
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => removeAvailabilitySlot(index)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <Button variant="outline" onClick={addAvailabilitySlot} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Aggiungi Fascia Oraria
            </Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAvailabilityDialog({ open: false, userId: '', userName: '' })}>
              Annulla
            </Button>
            <Button onClick={handleSaveAvailability} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salva Disponibilità'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => !open && setDeleteDialog({ open: false, userId: '', userName: '' })}>
        <DialogContent>
          {(() => {
            const target = profiles.find(p => p.id === deleteDialog.userId);
            const isParent = target?.role === 'parent';
            // Chi ha anche un altro genitore resta a lui (trash_account, migrazione 0077)
            const ownChildren = isParent ? profiles.filter(p => p.parent_id === deleteDialog.userId) : [];
            const children = ownChildren.filter(c => guardiansOf(c.id).length === 0);
            const keptChildren = ownChildren.filter(c => guardiansOf(c.id).length > 0);
            const childIds = children.map(c => c.id);
            const ownEnrollments = enrollments.filter(e => e.student_id === deleteDialog.userId).length;
            const childEnrollments = enrollments.filter(e => childIds.includes(e.student_id)).length;
            const totalEnrollments = ownEnrollments + childEnrollments;
            return (
              <>
                <DialogHeader>
                  <DialogTitle>Elimina Utente</DialogTitle>
                  <DialogDescription asChild>
                    <div className="space-y-3">
                      <p>
                        Sei sicuro di voler eliminare l'utente <strong>{deleteDialog.userName}</strong>?
                        L'accesso viene bloccato subito. {TRASH_RECOVERY_HINT} Il ripristino rimette accesso, password,
                        file e dati com'erano.
                      </p>
                      {isParent && children.length > 0 && (
                        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
                          <p className="font-semibold text-destructive mb-2">
                            ⚠️ Verranno eliminati in cascata:
                          </p>
                          <ul className="list-disc pl-5 space-y-1 text-foreground">
                            <li>
                              <strong>{children.length}</strong> {children.length === 1 ? 'alunno figlio' : 'alunni figli'}:
                              <span className="ml-1 text-muted-foreground">
                                {children.map(c => c.full_name).join(', ')}
                              </span>
                            </li>
                            {totalEnrollments > 0 && (
                              <li>
                                <strong>{totalEnrollments}</strong> {totalEnrollments === 1 ? 'iscrizione a corso' : 'iscrizioni a corsi'}
                              </li>
                            )}
                            <li>Progressi, compiti, presenze e dati correlati</li>
                          </ul>
                        </div>
                      )}
                      {keptChildren.length > 0 && (
                        <p className="text-sm text-muted-foreground">
                          {keptChildren.map(c => `${c.full_name} resta con ${otherParentNames(c, deleteDialog.userId).join(', ')}`).join('; ')}:
                          ha anche un altro genitore, che diventa il genitore principale.
                        </p>
                      )}
                      {isParent && ownChildren.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                          Questo genitore non ha alunni figli associati.
                        </p>
                      )}
                      {!isParent && ownEnrollments > 0 && (
                        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
                          Verranno rimosse anche <strong>{ownEnrollments}</strong> {ownEnrollments === 1 ? 'iscrizione' : 'iscrizioni'} a corsi.
                        </div>
                      )}
                    </div>
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDeleteDialog({ open: false, userId: '', userName: '' })}>
                    Annulla
                  </Button>
                  <Button variant="destructive" onClick={handleDeleteUser} disabled={isSaving}>
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (isParent && children.length > 0 ? `Elimina genitore + ${children.length} ${children.length === 1 ? 'figlio' : 'figli'}` : 'Elimina')}
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Assign Children Dialog */}
      <Dialog open={assignChildrenDialog.open} onOpenChange={(open) => !open && setAssignChildrenDialog({ open: false, parentId: '', parentName: '' })}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Assegna Figli - {assignChildrenDialog.parentName}</DialogTitle>
            <DialogDescription>
              Seleziona i figli di questo genitore. Se uno studente ha già un genitore, lo mantiene e
              questo diventa il secondo genitore: entrambi accedono all'area riservata.
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={assignSearch}
              onChange={(e) => setAssignSearch(e.target.value)}
              placeholder="Cerca studente per nome o username…"
              className="pl-9"
              aria-label="Cerca studente"
            />
          </div>
          <div className="py-2 space-y-3 max-h-[55vh] overflow-y-auto">
            {getAvailableChildrenForAssignment().length === 0 ? (
              <div className="text-center py-6 text-muted-foreground border-dashed border rounded-lg">
                <GraduationCap className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nessuno studente trovato</p>
              </div>
            ) : (
              getAvailableChildrenForAssignment().map(student => {
                const others = otherParentNames(student, assignChildrenDialog.parentId);
                return (
                <div key={student.id} className="flex items-center gap-3 p-2 border rounded-lg">
                  <Checkbox
                    id={`child-${student.id}`}
                    checked={selectedChildrenToAssign.includes(student.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedChildrenToAssign([...selectedChildrenToAssign, student.id]);
                      } else {
                        setSelectedChildrenToAssign(selectedChildrenToAssign.filter(c => c !== student.id));
                      }
                    }}
                  />
                  <label htmlFor={`child-${student.id}`} className="flex items-center gap-2 cursor-pointer flex-1">
                    <div className="w-8 h-8 rounded-full bg-tech-teal/20 flex items-center justify-center">
                      <GraduationCap className="w-4 h-4 text-tech-teal" />
                    </div>
                    <div>
                      <div className="font-medium">{student.full_name}</div>
                      {student.username && (
                        <div className="text-xs text-muted-foreground">@{student.username}</div>
                      )}
                      {others.length > 0 && (
                        <div className="text-xs text-purple-700 dark:text-purple-300">
                          Genitore: {others.join(', ')}
                          {selectedChildrenToAssign.includes(student.id) && !isChildOf(student, assignChildrenDialog.parentId) && ' · si aggiunge come secondo genitore'}
                        </div>
                      )}
                    </div>
                  </label>
                </div>
                );
              })
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignChildrenDialog({ open: false, parentId: '', parentName: '' })}>
              Annulla
            </Button>
            <Button onClick={handleSaveChildrenAssignment} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salva'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {pauseStudent && (
        <SubscriptionPauseDialog
          open={!!pauseStudent}
          onOpenChange={(open) => !open && setPauseStudent(null)}
          student={pauseStudent}
          pause={pauses.byStudent.get(pauseStudent.id) ?? null}
          onSaved={pauses.reload}
        />
      )}

      {/* Lesson Balance Manager Dialog */}
      <LessonBalanceManager
        open={balanceDialog.open}
        onOpenChange={(open) => !open && setBalanceDialog({ open: false, userId: '', userName: '', balance: 0 })}
        studentId={balanceDialog.userId}
        studentName={balanceDialog.userName}
        currentBalance={balanceDialog.balance}
        onBalanceUpdated={fetchData}
      />

      {/* Create User Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={(open) => { setCreateDialogOpen(open); if (!open) setLinkChildrenOf(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Crea nuovo utente</DialogTitle>
            <DialogDescription>
              Crea un account per un genitore (con o senza figlio) oppure per un insegnante. Verrà inviata una email di benvenuto.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Tipo account</Label>
              <Select value={createForm.role} onValueChange={(v) => setCreateForm(prev => ({ ...prev, role: v as 'parent' | 'parent_only' | 'teacher' }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="parent">Genitore + Figlio</SelectItem>
                  <SelectItem value="parent_only">Solo genitore</SelectItem>
                  <SelectItem value="teacher">Insegnante</SelectItem>
                </SelectContent>
              </Select>
              {createForm.role === 'parent_only' && (
                <p className="text-xs text-muted-foreground mt-1">
                  Per esempio il secondo genitore: dopo la creazione scegli i suoi figli, anche se hanno già un genitore.
                </p>
              )}
            </div>
            <div>
              <Label>Nome completo {createForm.role === 'teacher' ? 'insegnante' : 'genitore'}</Label>
              <Input
                value={createForm.fullName}
                onChange={(e) => setCreateForm(prev => ({ ...prev, fullName: e.target.value }))}
                placeholder="Mario Rossi"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                placeholder="email@esempio.it"
              />
            </div>
            <div>
              <Label>Password (min. 6 caratteri)</Label>
              <div className="flex gap-2">
                <Input
                  value={createForm.password}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Password"
                />
                <Button type="button" variant="outline" onClick={generatePassword}>Genera</Button>
              </div>
            </div>

            {createForm.role === 'parent' && (
              <div className="border-t pt-4">
                <h4 className="font-semibold text-sm mb-3">Dati del figlio</h4>
                <div className="space-y-4">
                  <div>
                    <Label>Nome del figlio</Label>
                    <Input
                      value={createForm.childName}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, childName: e.target.value }))}
                      placeholder="Luca Rossi"
                    />
                  </div>
                  <div>
                    <Label>Username del figlio (per il login)</Label>
                    <Input
                      value={createForm.childUsername}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, childUsername: e.target.value }))}
                      placeholder="lucarossi"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Solo lettere, numeri e underscore.</p>
                  </div>
                  <div>
                    <Label>Corso da assegnare (opzionale)</Label>
                    <Select value={createForm.courseId} onValueChange={(v) => setCreateForm(prev => ({ ...prev, courseId: v }))}>
                      <SelectTrigger><SelectValue placeholder="Nessun corso" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Nessun corso</SelectItem>
                        {courses.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.emoji} {c.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="create-lesson-balance">Lezioni da attribuire (saldo iniziale)</Label>
                    <Input
                      id="create-lesson-balance"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={500}
                      step={1}
                      value={createForm.lessonBalance}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, lessonBalance: e.target.value }))}
                      placeholder="Es. 10"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Totale lezioni del pacchetto. Metti 0 se non ha ancora pagato.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)} disabled={creatingUser}>
              Annulla
            </Button>
            <Button onClick={handleCreateUser} disabled={creatingUser}>
              {creatingUser ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Creazione...</> : 'Crea utente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BackgroundCheckDialog
        open={!!checkDialogTeacher}
        onOpenChange={(o) => !o && setCheckDialogTeacher(null)}
        teacher={checkDialogTeacher}
        check={checkDialogTeacher ? backgroundChecks.get(checkDialogTeacher.id) : undefined}
        onSaved={refreshBackgroundChecks}
      />

      <MfaResetDialog
        open={!!mfaDialogUser}
        onOpenChange={(o) => !o && setMfaDialogUser(null)}
        user={mfaDialogUser}
        status={mfaDialogUser ? mfaStatus.get(mfaDialogUser.id) : undefined}
        onDone={refreshMfaStatus}
      />
    </div>
  );
}
