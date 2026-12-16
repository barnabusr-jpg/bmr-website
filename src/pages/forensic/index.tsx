"use client";

import { useState, useEffect, useMemo, useRef, useCallback, type FormEvent } from 'react';
import ForensicDiagnosticWizard from '../../components/ForensicDiagnosticWizard';
import ForensicCommandCockpit from '../../components/ForensicCommandCockpit';
import QuadScopeForm from '../../components/QuadScopeForm';
import { GovernanceSupplementView } from '../../components/GovernanceSupplementView';
import {
  ShieldAlert, ArrowRight, Users, CheckCircle, Mail, Loader2, Lock,
  FileText, ChevronRight, Copy, Check, Printer, RotateCcw, AlertTriangle, Building2
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { compressToEncodedURIComponent } from 'lz-string';
import { calculateForensicMetrics } from '../../lib/forensicCalculus';
import {
  computeRegulatoryAuditItems,
  resolveClientIndustry,
  CLIENT_INDUSTRY_OPTIONS,
  type ClientIndustry
} from '@/lib/forensicRegulatoryCalculus';

// Diagnostic Dossier Components & Context
import { DiagnosticProvider } from '../../context/DiagnosticContext';
import HeaderScopeBlock from '../../components/diagnostic/HeaderScopeBlock';
import MetricRelationshipHierarchyLine from '../../components/diagnostic/MetricRelationshipHierarchyLine';
import BoardExecutiveBriefingBlock from '../../components/diagnostic/BoardExecutiveBriefingBlock';
import QuadNodeSummaryMatrixTable from '../../components/diagnostic/QuadNodeSummaryMatrixTable';

type FunnelPillar = 'IGF' | 'AVS' | 'HAI';
type PersonaKey = 'EXECUTIVE' | 'TECH_MGMT' | 'OPS_MGMT' | 'SYSTEM_USER';

const sanitizeOrgKey = (org: string): string => org.trim().replace(/\s+/g, ' ');

const cleanUuid = (val?: string | null): string => {
  if (!val || typeof val !== 'string') return '';
  return val.trim().replace(/^["']|["']$/g, '');
};

const isValidUuid = (val?: string | null): boolean => {
  const sanitized = cleanUuid(val);
  return Boolean(sanitized && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sanitized));
};

const QUAD_PERSONA_TYPES: Record<PersonaKey, string[]> = {
  EXECUTIVE: ['EXECUTIVE', 'EXEC', 'IGF', 'STRATEGIC'],
  TECH_MGMT: ['TECH_MGMT', 'TECH', 'TECHNICAL', 'AVS', 'DEVOPS'],
  OPS_MGMT: ['OPS_MGMT', 'OPS', 'MANAGERIAL', 'MGR', 'HAI', 'OPERATIONS'],
  SYSTEM_USER: ['SYSTEM_USER', 'SYS', 'USER', 'OPERATOR', 'CORE_SYSTEM', 'TERMINAL', 'SYSTEM'],
};

const PERSONA_ALIAS_MAP: Record<string, PersonaKey> = Object.entries(QUAD_PERSONA_TYPES).reduce(
  (acc, [canonicalKey, aliases]) => {
    acc[canonicalKey] = canonicalKey as PersonaKey;
    aliases.forEach(alias => {
      acc[alias.toUpperCase()] = canonicalKey as PersonaKey;
    });
    return acc;
  },
  {} as Record<string, PersonaKey>
);

const resolvePersonaKey = (rawRole?: string | null): PersonaKey | null => {
  if (!rawRole) return null;
  const clean = rawRole.toUpperCase().trim();

  if (clean in PERSONA_ALIAS_MAP) {
    return PERSONA_ALIAS_MAP[clean];
  }

  if (clean.includes('MANAG') || clean.includes('MGR') || clean.includes('OPS')) return 'OPS_MGMT';
  if (clean.includes('TECH') || clean.includes('DEVOPS')) return 'TECH_MGMT';
  if (clean.includes('EXEC') || clean.includes('STRATEGIC')) return 'EXECUTIVE';
  if (clean.includes('USER') || clean.includes('SYS')) return 'SYSTEM_USER';

  return null;
};

const PERSONA_DISPLAY_LABELS: Record<PersonaKey, { node: string; title: string; subtitle: string }> = {
  EXECUTIVE: {
    node: 'NODE 01',
    title: 'Executive & Governance',
    subtitle: 'Fiduciary & Policy Ceilings',
  },
  TECH_MGMT: {
    node: 'NODE 02',
    title: 'Engineering & Infrastructure',
    subtitle: 'Delivery, Workflow Safety & Schema Drift',
  },
  OPS_MGMT: {
    node: 'NODE 03',
    title: 'Operations & Management',
    subtitle: 'Alert Noise & Validation Fatigue',
  },
  SYSTEM_USER: {
    node: 'NODE 04',
    title: 'Frontline System Execution',
    subtitle: 'Human-in-the-Loop Runtime Realities',
  },
};

const FRESH_EMPTY_EMAILS: Record<PersonaKey, string> = {
  EXECUTIVE: '',
  TECH_MGMT: '',
  OPS_MGMT: '',
  SYSTEM_USER: '',
};

interface TriangulationState {
  companyName: string;
  pillar: FunnelPillar;
  industry: ClientIndustry;
  emails: Record<PersonaKey, string>;
  completions: Record<PersonaKey, boolean>;
  responses: Record<string, any>;
}

// Sends the signed-in admin's Supabase token when there is one (admin tab opened from the dashboard).
// Invited respondents have no session, so for them no header is added.
async function sendWithSession(url: string, init: RequestInit = {}) {
  let token: string | undefined;
  try {
    const { data } = await supabase.auth.getSession();
    token = data?.session?.access_token;
  } catch {
    token = undefined;
  }
  return fetch(url, {
    ...init,
    headers: { ...(init.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
}

// Admin-only reads and creates go through the server. Without the admin sign-in they return nothing.
async function adminGetAudit(q: { id?: string; org?: string }): Promise<any | null> {
  const qs = q.id ? `id=${encodeURIComponent(q.id)}` : `org=${encodeURIComponent(q.org || '')}`;
  try {
    const res = await sendWithSession(`/api/admin/quad-audit?${qs}`);
    if (!res.ok) return null;
    const body = await res.json();
    return body?.audit ?? null;
  } catch {
    return null;
  }
}

async function checkIsAdmin(): Promise<boolean> {
  try {
    const res = await sendWithSession('/api/admin/whoami');
    if (!res.ok) return false;
    const body = await res.json();
    return body?.admin === true;
  } catch {
    return false;
  }
}

export default function ForensicEngineRoot() {
  const [viewState, setViewState] = useState<'INTAKE' | 'HUB' | 'SCOPE' | 'WIZARD' | 'COCKPIT' | 'THANK_YOU'>('HUB');
  // Who provides the scope numbers for this audit. BMR is the default; the choice is sent with the batch send.
  const [scopeMode, setScopeMode] = useState<'BMR' | 'CLIENT'>('BMR');
  const [hasSynced, setHasSynced] = useState(false);
  const [dossierTab, setDossierTab] = useState<'METRICS' | 'REMEDIATION' | 'INSPECTORATE'>('METRICS');
  const [companyName, setCompanyName] = useState('');
  const [clientIndustry, setClientIndustry] = useState<ClientIndustry>('CROSS_SECTOR_ENTERPRISE');
  const [isCompanyFromDB, setIsCompanyFromDB] = useState(false);
  const [activePillar, setActivePillar] = useState<FunnelPillar>('IGF');
  const [authorizedAdmin, setAuthorizedAdmin] = useState<boolean | null>(null);
  const [sendingNudgeRole, setSendingNudgeRole] = useState<PersonaKey | null>(null);
  const [isDispatchingBatch, setIsDispatchingBatch] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeAuditId, setActiveAuditId] = useState<string | null>(null);

  const isSyncingRef = useRef(false);
  const didBootRef = useRef(false);
  const completedParticipantRef = useRef<Set<string>>(new Set());
  const accessCodeRef = useRef<string | null>(null);
  const scopeSubmittedRef = useRef<boolean>(false);
  const isAdminRef = useRef(false);

  const [emails, setEmails] = useState<Record<PersonaKey, string>>(FRESH_EMPTY_EMAILS);
  const [triangulation, setTriangulation] = useState<TriangulationState | null>(null);
  const [activePersona, setActivePersona] = useState<PersonaKey | null>(null);
  const [inputError, setInputError] = useState('');

  const companyNameRef = useRef(companyName);
  const clientIndustryRef = useRef(clientIndustry);
  const activePillarRef = useRef(activePillar);
  const emailsRef = useRef(emails);
  const activeAuditIdRef = useRef(activeAuditId);
  const triangulationRef = useRef(triangulation);

  useEffect(() => { companyNameRef.current = companyName; }, [companyName]);
  useEffect(() => { clientIndustryRef.current = clientIndustry; }, [clientIndustry]);
  useEffect(() => { activePillarRef.current = activePillar; }, [activePillar]);
  useEffect(() => { emailsRef.current = emails; }, [emails]);
  useEffect(() => { activeAuditIdRef.current = activeAuditId; }, [activeAuditId]);
  useEffect(() => { triangulationRef.current = triangulation; }, [triangulation]);

  const synchronizeEngineDataMatrix = useCallback(async (force = false) => {
    if (isSyncingRef.current && !force) return;
    isSyncingRef.current = true;

    const params = typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();

    let idParam = cleanUuid(params.get('id') || activeAuditIdRef.current);
    const orgParam = params.get('org') || params.get('entity') || params.get('entity_code') || companyNameRef.current;
    const rawRole = params.get('role') || params.get('persona');
    const viewParam = params.get('view');
    const flowParam = params.get('flow');
    const sectorParam = params.get('sector') || params.get('industry');

    let targetCompanyName = sanitizeOrgKey(orgParam || '');

    try {
      let roleParam = resolvePersonaKey(rawRole);
      const codeParam = (params.get('code') || '').trim();
      let verified: any = null;

      if (codeParam) {
        accessCodeRef.current = codeParam.toUpperCase();
      }

      // Hydrate audit_id, org_name, and persona fallback when arriving via email code
      if (codeParam) {
        const verifyRes = await fetch(`/api/verify-code?code=${encodeURIComponent(codeParam)}`);
        if (verifyRes.ok) {
          verified = await verifyRes.json();
          const { op, audit } = verified;

          const resolvedId = cleanUuid(audit?.id || op?.audit_id);
          if (resolvedId && isValidUuid(resolvedId) && !idParam) {
            idParam = resolvedId;
            setActiveAuditId(resolvedId);
            activeAuditIdRef.current = resolvedId;
          }

          if (audit?.org_name && !targetCompanyName) {
            targetCompanyName = sanitizeOrgKey(audit.org_name);
            setCompanyName(audit.org_name);
            setIsCompanyFromDB(true);
          }

          // If role was missing in URL, derive from operators.persona_type
          if (!roleParam && op?.persona_type) {
            roleParam = resolvePersonaKey(op.persona_type);
          }
        }
      }

      // IMPORTANT: compute after hydration
      const isParticipantRoute = !!roleParam;

      const normalizedCode = (accessCodeRef.current || codeParam).toUpperCase();
      const participantKey =
        isParticipantRoute && normalizedCode && roleParam
          ? `${normalizedCode}:${roleParam}`
          : null;

      if (participantKey && completedParticipantRef.current.has(participantKey)) {
        // We already completed this stakeholder track; do not re-open the wizard.
        isSyncingRef.current = false;
        setViewState('THANK_YOU');
        setHasSynced(true);
        return;
      }

      // Admin mode comes from the real sign-in (checked on the server), never from the web address.
      const isAdminSession = !isParticipantRoute && isAdminRef.current;

      if (!idParam && targetCompanyName && isAdminSession) {
        const matchedAudit = await adminGetAudit({ org: targetCompanyName });

        if (matchedAudit?.id) {
          const resolvedCleanId = cleanUuid(matchedAudit.id);
          idParam = resolvedCleanId;
          setActiveAuditId(resolvedCleanId);
          activeAuditIdRef.current = resolvedCleanId;
        }
      }

      if (isParticipantRoute && roleParam) {
        let fetchedOrg = targetCompanyName;
        let fetchedSector = sectorParam || clientIndustryRef.current;
        let fetchedResponses: Record<string, any> = {};

        if (idParam && isValidUuid(idParam)) {
          setActiveAuditId(idParam);
          activeAuditIdRef.current = idParam;

          // A stakeholder gets the organisation, sector and track status from the access-code check.
          // An admin previewing a track reads the audit through the admin route.
          const participantAudit: any = verified?.audit
            ? { org_name: verified.audit.org_name, sector: verified.audit.sector, raw_responses: null }
            : (isAdminRef.current ? await adminGetAudit({ id: idParam }) : null);

          if (participantAudit) {
            if (participantAudit.org_name) fetchedOrg = participantAudit.org_name;
            if (participantAudit.sector) fetchedSector = participantAudit.sector;
            if (participantAudit.raw_responses && typeof participantAudit.raw_responses === 'object' && !Array.isArray(participantAudit.raw_responses)) {
              fetchedResponses = participantAudit.raw_responses;
            }
          }
        }

        if (fetchedOrg) {
          setCompanyName(fetchedOrg);
          setIsCompanyFromDB(true);
        }

        const canonicalIndustry = resolveClientIndustry(fetchedSector);
        setClientIndustry(canonicalIndustry);

        setActivePersona(roleParam);
        const resolvedPillar: FunnelPillar = roleParam === 'OPS_MGMT' ? 'HAI' : roleParam === 'TECH_MGMT' ? 'AVS' : 'IGF';
        setActivePillar(resolvedPillar);

        const effectiveResponses = Object.keys(fetchedResponses).length > 0 
          ? fetchedResponses 
          : (triangulationRef.current?.responses || {});

        const vc = verified?.quad_completions;
        const completionsMap: Record<PersonaKey, boolean> = vc
          ? {
              EXECUTIVE: Boolean(vc.EXECUTIVE),
              TECH_MGMT: Boolean(vc.TECH_MGMT),
              OPS_MGMT: Boolean(vc.OPS_MGMT),
              SYSTEM_USER: Boolean(vc.SYSTEM_USER)
            }
          : {
              EXECUTIVE: Boolean(effectiveResponses['QUAD_EXE_COMPLETE']),
              TECH_MGMT: Boolean(effectiveResponses['QUAD_TEC_COMPLETE']),
              OPS_MGMT: Boolean(effectiveResponses['QUAD_MGR_COMPLETE']),
              SYSTEM_USER: Boolean(effectiveResponses['QUAD_SYS_COMPLETE'])
            };

        // If the participant's track is already completed in the DB, do not re-open WIZARD after refresh.
        if ((accessCodeRef.current || codeParam) && completionsMap[roleParam]) {
          setViewState('THANK_YOU');
          setHasSynced(true);
          isSyncingRef.current = false;
          return;
        }

        setTriangulation(prev => ({
          companyName: fetchedOrg || prev?.companyName || "Quad Node Client System",
          pillar: resolvedPillar,
          industry: canonicalIndustry,
          emails: prev?.emails || FRESH_EMPTY_EMAILS,
          completions: completionsMap,
          responses: Object.keys(fetchedResponses).length > 0 ? fetchedResponses : (prev?.responses || {})
        }));

        // Operations Manager only, and only when BMR chose "client provides" and nothing is saved yet.
        const sc = verified?.scope;
        scopeSubmittedRef.current = !!sc?.submitted;
        const needsScope = roleParam === 'OPS_MGMT' && !!sc && sc.mode === 'CLIENT' && !!sc.open && !sc.frozen && !!(accessCodeRef.current || codeParam);
        setViewState(needsScope ? 'SCOPE' : 'WIZARD');
        setHasSynced(true);
        return;
      }

      if (isAdminSession && flowParam === 'quad_node' && !idParam && !targetCompanyName) {
        setEmails(FRESH_EMPTY_EMAILS);
        setViewState('INTAKE');
        setHasSynced(true);
        return;
      }

      let activeAudit: any = null;

      if (idParam && isValidUuid(idParam)) {
        activeAudit = await adminGetAudit({ id: idParam });
      } else if (targetCompanyName) {
        activeAudit = await adminGetAudit({ org: targetCompanyName });
      }

      let calculatedPillar: FunnelPillar = activePillarRef.current;
      let calculatedIndustry: ClientIndustry = clientIndustryRef.current;

      if (activeAudit) {
        const cleanAuditId = cleanUuid(activeAudit.id);
        setActiveAuditId(cleanAuditId);
        activeAuditIdRef.current = cleanAuditId;
        setCompanyName(activeAudit.org_name);
        setIsCompanyFromDB(true);

        calculatedIndustry = resolveClientIndustry(activeAudit.sector || sectorParam);
        setClientIndustry(calculatedIndustry);

        const rawResponses =
          activeAudit.raw_responses && typeof activeAudit.raw_responses === 'object' && !Array.isArray(activeAudit.raw_responses)
            ? activeAudit.raw_responses
            : {};

        const completionsMap: Record<PersonaKey, boolean> = {
          EXECUTIVE: Boolean(rawResponses['QUAD_EXE_COMPLETE']),
          TECH_MGMT: Boolean(rawResponses['QUAD_TEC_COMPLETE']),
          OPS_MGMT: Boolean(rawResponses['QUAD_MGR_COMPLETE']),
          SYSTEM_USER: Boolean(rawResponses['QUAD_SYS_COMPLETE'])
        };

        setTriangulation(prev => ({
          companyName: activeAudit.org_name,
          pillar: calculatedPillar,
          industry: calculatedIndustry,
          emails: prev?.emails || FRESH_EMPTY_EMAILS,
          completions: completionsMap,
          responses: rawResponses
        }));

        if (viewParam === 'cockpit' || viewParam === 'results' || flowParam === 'results') {
          setViewState('COCKPIT');
        } else {
          setViewState('HUB');
        }
      } else if (targetCompanyName) {
        setTriangulation(prev => ({
          companyName: targetCompanyName,
          pillar: calculatedPillar,
          industry: calculatedIndustry,
          emails: prev?.emails || FRESH_EMPTY_EMAILS,
          completions: prev?.completions || { EXECUTIVE: false, TECH_MGMT: false, OPS_MGMT: false, SYSTEM_USER: false },
          responses: prev?.responses || {}
        }));
        setViewState('HUB');
      } else {
        setEmails(FRESH_EMPTY_EMAILS);
        setViewState('INTAKE');
      }
    } catch (err) {
      console.error("QUAD_NODE_SYNC_ERROR:", err);
    } finally {
      isSyncingRef.current = false;
      setHasSynced(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && !didBootRef.current) {
      try {
        const params = new URLSearchParams(window.location.search);
        const rawRole = params.get('role') || params.get('persona');
        const codeVal = (params.get('code') || '').trim();

        if (codeVal) {
          accessCodeRef.current = codeVal.toUpperCase();
        }

        const roleParam = resolvePersonaKey(rawRole);
        const isParticipantRoute = !!roleParam;

        // A stakeholder arrives with a role or an access code. Anyone else must be the signed-in admin,
        // which the server confirms. The web address alone never switches admin mode on.
        const isParticipant = isParticipantRoute || !!codeVal;
        didBootRef.current = true;

        if (isParticipant) {
          setAuthorizedAdmin(true);
          synchronizeEngineDataMatrix().finally(() => {
            setHasSynced(true);
          });
        } else {
          checkIsAdmin().then((isAdmin) => {
            isAdminRef.current = isAdmin;
            setAuthorizedAdmin(isAdmin);
            if (isAdmin) {
              synchronizeEngineDataMatrix().finally(() => {
                setHasSynced(true);
              });
            } else {
              setHasSynced(true);
            }
          });
        }
      } catch (e) {
        console.error("Hydration parsing error:", e);
        setAuthorizedAdmin(false);
        setHasSynced(true);
      }
    }
  }, [synchronizeEngineDataMatrix]);

  useEffect(() => {
    if (viewState !== 'HUB' || !activeAuditId) return;

    const intervalId = window.setInterval(() => {
      synchronizeEngineDataMatrix(true);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [viewState, activeAuditId, synchronizeEngineDataMatrix]);

  const handleUpdateEmailEntry = (persona: PersonaKey, newEmail: string) => {
    setEmails(prev => ({ ...prev, [persona]: newEmail }));
    setTriangulation(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        emails: { ...prev.emails, [persona]: newEmail }
      };
    });
  };

  const handlePersonaAnswersSaved = async (personaAnswers?: Record<string, string>) => {
    if (!activePersona) return;

    const canonicalPersona: PersonaKey = (resolvePersonaKey(activePersona) || activePersona) as PersonaKey;

    // Resolve audit id from state/ref
    const targetAuditId = cleanUuid(activeAuditId || activeAuditIdRef.current);

    const quadMarkerMap: Record<PersonaKey, string> = {
      EXECUTIVE: 'QUAD_EXE_COMPLETE',
      TECH_MGMT: 'QUAD_TEC_COMPLETE',
      OPS_MGMT: 'QUAD_MGR_COMPLETE',
      SYSTEM_USER: 'QUAD_SYS_COMPLETE'
    };

    const markerKey = quadMarkerMap[canonicalPersona];
    if (!markerKey) {
      console.error(`[Save Handler] Failed to resolve quad marker key for persona: "${activePersona}"`);
      setActivePersona(null);
      setViewState('HUB');
      return;
    }

    if (!targetAuditId || !isValidUuid(targetAuditId)) {
      console.warn('[Save Handler] Missing or invalid targetAuditId; database write bypassed:', targetAuditId);
      setActivePersona(null);
      setViewState('HUB');
      return;
    }

    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
    const accessCode = accessCodeRef.current || params.get('code')?.trim().toUpperCase() || null;
    const timestamp = new Date().toISOString();

    const answersToSave = {
      ...(personaAnswers || {}),
      [markerKey]: timestamp
    };

    try {
      const res = await sendWithSession('/api/submit-quad-node', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          auditId: targetAuditId,
          accessCode,
          markerKey,
          personaAnswers: answersToSave
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }

      const updatedRaw = data?.raw_responses || answersToSave;

      // Update UI immediately from authoritative server result
      setTriangulation(prev => prev ? ({
        ...prev,
        completions: {
          EXECUTIVE: Boolean(updatedRaw['QUAD_EXE_COMPLETE']),
          TECH_MGMT: Boolean(updatedRaw['QUAD_TEC_COMPLETE']),
          OPS_MGMT: Boolean(updatedRaw['QUAD_MGR_COMPLETE']),
          SYSTEM_USER: Boolean(updatedRaw['QUAD_SYS_COMPLETE'])
        },
        responses: updatedRaw
      }) : prev);

      // Mark completion to prevent re-opening wizard on next sync tick
      if (accessCode) {
        completedParticipantRef.current.add(`${accessCode}:${canonicalPersona}`);
      }
    } catch (err: any) {
      console.error('[Save Handler] Persistence exception:', err);
      alert(`Failed to save track completion: ${err?.message || 'Unknown error'}`);
      return;
    }

    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('stakeholder_runtime_role');
      ['EXECUTIVE', 'TECH_MGMT', 'OPS_MGMT', 'SYSTEM_USER', 'IGF', 'AVS', 'HAI'].forEach(k =>
        window.sessionStorage.removeItem(`quad_cache_${k}`)
      );
    }

    setActivePersona(null);

    // Route external stakeholders to THANK_YOU, admins back to HUB
    if (accessCode) setViewState('THANK_YOU');
    else setViewState('HUB');

    // Optional cleanup: remove role/persona so URL can’t keep forcing participant mode
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('role');
        url.searchParams.delete('persona');
        window.history.replaceState({}, '', url.toString());
      } catch {}
    }
  };

  const handleInitializeTriangulation = async (e: FormEvent) => {
    e.preventDefault();
    const sanitizedInput = companyName.trim();

    if (!sanitizedInput) {
      setInputError('Organization name is required.');
      return;
    }

    setInputError('');

    try {
      const createRes = await sendWithSession('/api/admin/quad-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgName: sanitizedInput, sector: clientIndustry }),
      });
      const created = await createRes.json().catch(() => ({}));
      if (!createRes.ok || !created?.id) throw new Error(created?.error || `HTTP ${createRes.status}`);

      const parentAuditId = cleanUuid(created.id);
      setActiveAuditId(parentAuditId);
      activeAuditIdRef.current = parentAuditId;

      if (typeof window !== 'undefined' && parentAuditId && isValidUuid(parentAuditId)) {
        const newUrl = `${window.location.pathname}?id=${parentAuditId}&org=${encodeURIComponent(sanitizedInput)}&sector=${encodeURIComponent(clientIndustry)}&flow=quad_node`;
        window.history.pushState({}, '', newUrl);
      }

      const initialTriangulation = {
        companyName: sanitizedInput,
        pillar: activePillar,
        industry: clientIndustry,
        emails: { ...emails },
        completions: { EXECUTIVE: false, TECH_MGMT: false, OPS_MGMT: false, SYSTEM_USER: false },
        responses: {}
      };

      setTriangulation(initialTriangulation);
      setViewState('HUB');
    } catch (error) {
      console.error("Quad Node setup exception:", error);
      setInputError(`Could not create the audit: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  };

  const handleTriggerNudge = async (persona: PersonaKey) => {
    const targetAudit = cleanUuid(activeAuditId || activeAuditIdRef.current);
    const currentEmails = triangulation?.emails || emails;
    const email = currentEmails[persona];

    if (!email || !email.trim()) {
      alert(`Please enter a valid email for ${PERSONA_DISPLAY_LABELS[persona].node}: ${PERSONA_DISPLAY_LABELS[persona].title}.`);
      return;
    }

    try {
      setSendingNudgeRole(persona);
      const res = await sendWithSession('/api/dispatch-directives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId: targetAudit,
          orgName: triangulation?.companyName || companyName,
          emails: { [persona]: email },
          parentAuditId: targetAudit,
          isNudge: true,
          flowType: 'quad_node'
        })
      });

      const contentType = res.headers.get('content-type') || '';
      const raw = await res.text();
      const data = contentType.includes('application/json') ? JSON.parse(raw) : { error: raw };

      if (!res.ok) {
        throw new Error(data?.message || data?.error || `HTTP ${res.status}`);
      }

      alert(`Reminder email sent to ${PERSONA_DISPLAY_LABELS[persona].title} (${email}).`);
    } catch (err: any) {
      console.error("Reminder dispatch exception:", err);
      alert(`Dispatch error: ${err?.message || String(err)}`);
    } finally {
      setSendingNudgeRole(null);
    }
  };

  const handleDispatchBatchEmails = async () => {
    const targetAudit = cleanUuid(activeAuditId || activeAuditIdRef.current);
    if (!targetAudit) {
      alert("Audit record reference is missing. Please re-enter organization name or refresh.");
      return;
    }

    const currentEmails = triangulation?.emails || emails;

    const missingRoles = [];
    if (!currentEmails.EXECUTIVE?.trim()) missingRoles.push(PERSONA_DISPLAY_LABELS.EXECUTIVE.title);
    if (!currentEmails.TECH_MGMT?.trim()) missingRoles.push(PERSONA_DISPLAY_LABELS.TECH_MGMT.title);
    if (!currentEmails.OPS_MGMT?.trim()) missingRoles.push(PERSONA_DISPLAY_LABELS.OPS_MGMT.title);
    if (!currentEmails.SYSTEM_USER?.trim()) missingRoles.push(PERSONA_DISPLAY_LABELS.SYSTEM_USER.title);

    if (missingRoles.length > 0) {
      alert(`Please enter emails for all 4 tracks before dispatching. Missing: ${missingRoles.join(", ")}`);
      return;
    }

    try {
      setIsDispatchingBatch(true);
      const res = await sendWithSession('/api/dispatch-directives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId: targetAudit,
          orgName: triangulation?.companyName || companyName,
          emails: currentEmails,
          parentAuditId: targetAudit,
          isNudge: false,
          flowType: 'quad_node',
          scopeMode
        })
      });

      const contentType = res.headers.get('content-type') || '';
      const raw = await res.text();
      const data = contentType.includes('application/json') ? JSON.parse(raw) : { error: raw };

      if (!res.ok) {
        throw new Error(data?.message || data?.error || `HTTP ${res.status}`);
      }

      if (data.success || !data.error) {
        alert('Templated assessment emails successfully dispatched to all 4 stakeholders.');
      } else {
        alert(`Dispatch failed: ${data.details || data.message || data.error || 'Server error'}`);
      }
    } catch (err: any) {
      console.error("Batch email dispatch exception:", err);
      alert(`Dispatch error: ${err?.message || String(err)}`);
    } finally {
      setIsDispatchingBatch(false);
    }
  };

  const handleSystemReset = () => {
    didBootRef.current = false;
    completedParticipantRef.current.clear();
    accessCodeRef.current = null;
    setAuthorizedAdmin(true);
    setHasSynced(false);

    setCompanyName('');
    setClientIndustry('CROSS_SECTOR_ENTERPRISE');
    setIsCompanyFromDB(false);
    setEmails(FRESH_EMPTY_EMAILS);
    setTriangulation(null);
    setActivePersona(null);
    setActiveAuditId(null);

    if (typeof window !== 'undefined') {
      const cleanUrl = `${window.location.pathname}?flow=quad_node`;
      window.history.replaceState({}, '', cleanUrl);
    }

    setViewState('INTAKE');
    setTimeout(() => { synchronizeEngineDataMatrix(true); }, 0);
  };

  const allPersonasComplete = useMemo(() => {
    if (!triangulation?.completions) return false;
    const c = triangulation.completions;
    return Boolean(c.EXECUTIVE && c.TECH_MGMT && c.OPS_MGMT && c.SYSTEM_USER);
  }, [triangulation?.completions]);

  const alignedCockpitMetrics = useMemo(() => {
    if (!triangulation) {
      return { multiplier: 1.0, complianceScore: 100, annualSalaryLeakage: 0, unhedgedLegalExposure: 0, isTierThreeExposure: false, regulatoryAlertActive: false };
    }

    const calculusSectorToken = 
      triangulation.industry === 'HEALTHCARE_LIFE_SCIENCES' ? 'SERVICES' :
      triangulation.industry === 'INDUSTRIAL_MANUFACTURING' ? 'INDUSTRIAL' :
      triangulation.industry === 'FINANCIAL_SERVICES' ? 'FINANCE' :
      'SERVICES';

    const calculated = calculateForensicMetrics(
      triangulation.companyName,
      triangulation.responses,
      calculusSectorToken
    );

    return {
      multiplier: calculated.multiplier,
      complianceScore: calculated.complianceScore,
      annualSalaryLeakage: calculated.annualSalaryLeakage,
      unhedgedLegalExposure: calculated.forensicInactionLiability,
      isTierThreeExposure: calculated.isTierThreeExposure,
      regulatoryAlertActive: calculated.regulatoryAlertActive
    };
  }, [triangulation]);

  const governanceMetrics = useMemo(() => ({
    totalLaborTaxPool: alignedCockpitMetrics.annualSalaryLeakage,
    exposure: alignedCockpitMetrics.unhedgedLegalExposure,
    decay: 24,
    spend: 1.2
  }), [alignedCockpitMetrics]);

  const governanceAnalytics = useMemo(() => ({
    reliabilityIndex: alignedCockpitMetrics.complianceScore,
    dominantBasis: "TECHNICAL_DEBT",
    dominantDriver: "PIPELINE_DRIFT",
    dominantVisibility: "PARTIAL",
    sampleSize: 10000
  }), [alignedCockpitMetrics.complianceScore]);

  const diagnosticProviderSector = useMemo(() => {
    if (!triangulation) return 'SERVICES' as const;
    if (triangulation.industry === 'HEALTHCARE_LIFE_SCIENCES') return 'HEALTHCARE' as const;
    if (triangulation.industry === 'INDUSTRIAL_MANUFACTURING') return 'INDUSTRIAL' as const;
    if (triangulation.industry === 'FINANCIAL_SERVICES') return 'FINANCE' as const;
    return 'SERVICES' as const;
  }, [triangulation]);

  const sowShareLink = useMemo(() => {
    if (typeof window === 'undefined' || !triangulation) return '';
    const payload = {
      org: triangulation.companyName,
      pillar: triangulation.pillar,
      industry: triangulation.industry,
      ans: triangulation.responses,
      expires: Date.now() + 86400000
    };
    const compressed = compressToEncodedURIComponent(JSON.stringify(payload));
    return `${window.location.origin}/sow-generator?matrix=${compressed}`;
  }, [triangulation]);

  const handleCopySOWLink = async () => {
    try {
      await navigator.clipboard.writeText(sowShareLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error('Clipboard write exception:', err);
    }
  };

  if (authorizedAdmin === false) {
    return (
      <div className="bg-slate-50 min-h-screen text-slate-600 font-mono flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-3">
          <p className="text-xs tracking-widest font-semibold">// Admin sign-in required</p>
          <p className="text-sm">Sign in on the dashboard, then reopen this page.</p>
          <a href="/admin/dashboard" className="inline-block text-xs underline">Go to the dashboard sign-in</a>
        </div>
      </div>
    );
  }

  if (authorizedAdmin === null || !hasSynced) {
    return (
      <div className="bg-slate-50 min-h-screen text-slate-500 font-mono flex items-center justify-center">
        <span className="text-xs tracking-widest font-semibold">// Authorizing security access...</span>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen text-slate-900 font-sans text-left overflow-x-hidden flex flex-col justify-center items-center py-12 px-4">
      {/* INTAKE SETUP VIEW WITH INDUSTRY SELECTOR */}
      {viewState === 'INTAKE' && (
        <div className="w-full max-w-lg border border-slate-200 bg-white p-8 md:p-10 text-left rounded-lg shadow-sm">
          <div className="border-b border-slate-100 pb-5 mb-8 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShieldAlert size={24} className="text-slate-900 shrink-0" />
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 leading-none">Quad Node Diagnostic Setup</h2>
                <span className="text-[11px] font-mono text-slate-500 font-medium block mt-1.5 uppercase tracking-wider">Configure Client & Sector Routing</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleInitializeTriangulation} className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-mono font-bold text-slate-700 uppercase tracking-wider block">Target Organization Name</label>
                {isCompanyFromDB && (
                  <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                    <Lock size={10} /> DATABASE RESOLVED
                  </span>
                )}
              </div>
              <input
                type="text"
                autoComplete="off"
                placeholder="e.g., Enterprise Client Systems"
                value={companyName}
                readOnly={isCompanyFromDB}
                onChange={(e) => !isCompanyFromDB && setCompanyName(e.target.value)}
                className={`w-full border p-3.5 text-sm text-slate-900 focus:outline-none transition-colors rounded-md font-medium ${
                  isCompanyFromDB ? 'bg-slate-100 border-slate-300 text-slate-700 cursor-not-allowed' : 'bg-slate-50 border-slate-200 focus:border-slate-900'
                }`}
              />
            </div>

            {/* CLIENT INDUSTRY DROPDOWN */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-mono font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 size={13} className="text-slate-500" /> Client Industry Vertical
                </label>
                <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">Governs Statutory Catalog</span>
              </div>
              <select
                value={clientIndustry}
                onChange={(e) => setClientIndustry(e.target.value as ClientIndustry)}
                className="w-full bg-slate-50 border border-slate-200 rounded-md p-3.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-slate-900 transition-colors cursor-pointer"
              >
                {CLIENT_INDUSTRY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} — {opt.description}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex justify-between items-center">
                <label className="text-xs font-mono font-bold text-slate-700 block uppercase tracking-wider">Quad Node Stakeholder Tracks</label>
                <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">// 4 Persona Channels</span>
              </div>

              {(Object.keys(emails) as PersonaKey[]).map((role) => (
                <div key={role}>
                  <div className="flex justify-between items-baseline mb-1 font-mono">
                    <span className="text-[11px] text-slate-700 font-bold uppercase tracking-wider">
                      {PERSONA_DISPLAY_LABELS[role].node} // {PERSONA_DISPLAY_LABELS[role].title}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase">
                      {PERSONA_DISPLAY_LABELS[role].subtitle}
                    </span>
                  </div>
                  <input
                    type="email"
                    placeholder={`e.g., ${role.toLowerCase()}@company.com`}
                    value={emails[role]}
                    onChange={(e) => setEmails({ ...emails, [role]: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-md px-3.5 py-3 text-xs text-slate-900 focus:outline-none focus:border-slate-900 transition-colors"
                  />
                </div>
              ))}
            </div>

            {inputError && (
              <span className="text-xs text-red-600 font-mono block font-semibold">{inputError}</span>
            )}

            <div className="pt-2">
              <button
                type="submit"
                className="w-full bg-slate-900 text-white font-bold text-xs py-3.5 uppercase tracking-wider rounded-md hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                Proceed to Stakeholder Monitor <ArrowRight size={14}/>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MONITOR HUB VIEW */}
      {viewState === 'HUB' && triangulation && (
        <div className="w-full max-w-2xl border border-slate-200 bg-white p-8 md:p-10 text-left rounded-lg shadow-sm">
          <div className="border-b border-slate-100 pb-4 mb-6 flex justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <Users size={20} className="text-slate-900" />
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Stakeholder Assessment Monitor</h2>
                <span className="text-[11px] font-mono text-slate-500 block mt-1 uppercase tracking-wider">
                  ORGANIZATION: {triangulation.companyName} | SECTOR: {CLIENT_INDUSTRY_OPTIONS.find(o => o.value === triangulation.industry)?.label || triangulation.industry}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSystemReset}
              className="text-xs font-mono font-bold text-slate-600 hover:text-slate-900 border border-slate-200 hover:border-slate-400 bg-slate-50 px-3 py-1.5 rounded uppercase tracking-wider transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={12} /> New Setup
            </button>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-5 mb-6 rounded-md">
            <span className="text-[11px] font-mono text-slate-500 block font-bold uppercase tracking-wider mb-4">Completion Status</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(Object.keys(triangulation.completions) as PersonaKey[]).map((persona) => {
                const completed = triangulation.completions[persona];
                return (
                  <div key={persona} className="border border-slate-200 bg-white p-4 rounded-md text-center flex flex-col items-center justify-center min-h-[74px]">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-bold">
                      {PERSONA_DISPLAY_LABELS[persona].node}
                    </span>
                    <span className="text-xs font-mono text-slate-800 uppercase tracking-tight block mb-2 font-bold truncate max-w-full">
                      {PERSONA_DISPLAY_LABELS[persona].title}
                    </span>
                    {completed ? (
                      <CheckCircle size={16} className="text-emerald-600 mt-1" />
                    ) : (
                      <div className="w-3 h-3 rounded-full bg-slate-200 border-2 border-slate-400 animate-pulse mt-1" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            {(Object.keys(triangulation.emails) as PersonaKey[]).map((persona) => {
              const isDone = triangulation.completions[persona];
              return (
                <div key={persona} className="border border-slate-200 bg-white p-5 rounded-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex-1 w-full sm:w-auto">
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-xs font-mono font-bold text-red-700">{PERSONA_DISPLAY_LABELS[persona].node}</span>
                      <span className="text-sm font-bold text-slate-900 uppercase tracking-wider">{PERSONA_DISPLAY_LABELS[persona].title}</span>
                    </div>
                    <input
                      type="email"
                      placeholder="Enter stakeholder email..."
                      value={triangulation.emails[persona] || ''}
                      onChange={(e) => handleUpdateEmailEntry(persona, e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-slate-900 rounded px-2.5 py-1.5 font-mono text-xs text-slate-800 transition-colors focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end shrink-0 pt-2 sm:pt-0">
                    {!isDone && (
                      <button
                        onClick={() => handleTriggerNudge(persona)}
                        disabled={sendingNudgeRole === persona || !triangulation.emails[persona]}
                        className="text-[11px] font-mono text-slate-500 font-bold hover:text-slate-900 transition-colors uppercase tracking-wider flex items-center gap-1.5 cursor-pointer bg-transparent border-0 disabled:opacity-50"
                      >
                        {sendingNudgeRole === persona ? <Loader2 size={12} className="animate-spin text-slate-900" /> : <Mail size={12}/>} Send Reminder
                      </button>
                    )}

                    <button
                      onClick={async () => {
                        const rawId = activeAuditId || activeAuditIdRef.current;
                        let cleanTargetId = cleanUuid(rawId);

                        if (!cleanTargetId && triangulation?.companyName) {
                          const matched = await adminGetAudit({ org: sanitizeOrgKey(triangulation.companyName) });

                          if (matched?.id) {
                            cleanTargetId = cleanUuid(matched.id);
                            setActiveAuditId(cleanTargetId);
                            activeAuditIdRef.current = cleanTargetId;
                          }
                        }
                        setActivePersona(persona);
                        setViewState('WIZARD');
                      }}
                      className={`px-4 py-2 text-xs uppercase tracking-wider font-bold rounded-md transition-colors flex items-center gap-2 cursor-pointer ${
                        isDone ? 'bg-emerald-700 text-white hover:bg-emerald-800' : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      {isDone ? 'Review Track' : 'Open Track'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ACTION BUTTONS BLOCK */}
          {(() => {
            const currentEmails = triangulation?.emails || emails;
            const hasAllEmails = Boolean(currentEmails?.EXECUTIVE?.trim()) &&
              Boolean(currentEmails?.TECH_MGMT?.trim()) &&
              Boolean(currentEmails?.OPS_MGMT?.trim()) &&
              Boolean(currentEmails?.SYSTEM_USER?.trim());

            return (
              <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="text-left">
                  <span className="text-[11px] font-mono text-slate-500 uppercase tracking-wider font-bold block">Consolidated Results Compilation</span>
                  {!allPersonasComplete && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm("Compile diagnostic metrics using currently available response data?")) {
                          setViewState('COCKPIT');
                        }
                      }}
                      className="text-xs text-red-600 font-mono font-bold uppercase tracking-wider hover:underline bg-transparent border-0 p-0 mt-1 cursor-pointer block"
                    >
                      Compile Partial Results
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold flex flex-col gap-1 w-full sm:w-auto">
                    Who provides the scope numbers?
                    <select
                      value={scopeMode}
                      onChange={(e) => setScopeMode(e.target.value === 'CLIENT' ? 'CLIENT' : 'BMR')}
                      disabled={isDispatchingBatch}
                      className="border border-slate-300 rounded px-2 py-2 text-xs font-sans normal-case tracking-normal text-slate-900 bg-white"
                      aria-label="Who provides the scope numbers?"
                    >
                      <option value="BMR">BMR provides</option>
                      <option value="CLIENT">Client provides (on the Operations Manager form)</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={handleDispatchBatchEmails}
                    disabled={isDispatchingBatch || !hasAllEmails}
                    className={`w-full sm:w-auto px-5 py-3.5 font-bold uppercase tracking-wider rounded-md transition-colors text-xs flex items-center justify-center gap-2 ${
                      hasAllEmails && !isDispatchingBatch
                        ? 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer shadow-sm'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    {isDispatchingBatch ? <Loader2 size={14} className="animate-spin text-slate-400" /> : <Mail size={14} />}
                    Send Emails
                  </button>

                  <button
                    onClick={() => setViewState('COCKPIT')}
                    disabled={!allPersonasComplete}
                    className={`w-full sm:w-auto px-6 py-3.5 font-bold uppercase tracking-wider rounded-md transition-colors text-xs ${
                      allPersonasComplete
                        ? 'bg-slate-900 text-white hover:bg-slate-800 cursor-pointer shadow-sm'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    Compile Diagnostic Matrix
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SCOPE NUMBERS (Operations Manager only, when the client provides them) */}
      {viewState === 'SCOPE' && (
        <QuadScopeForm
          auditId={cleanUuid(activeAuditId || activeAuditIdRef.current) || ''}
          accessCode={accessCodeRef.current || ''}
          companyName={triangulation?.companyName || companyName}
          replacing={!!scopeSubmittedRef.current}
          onDone={() => setViewState('WIZARD')}
        />
      )}

      {/* DIAGNOSTIC WIZARD VIEW */}
      {viewState === 'WIZARD' && triangulation && activePersona && (
        <ForensicDiagnosticWizard
          companyName={triangulation.companyName}
          activePillar={triangulation.pillar}
          persona={activePersona}
          role={activePersona}
          onComplete={handlePersonaAnswersSaved}
        />
      )}

      {/* THANK YOU COMPLETION VIEW */}
      {viewState === 'THANK_YOU' && (
        <div className="w-full max-w-lg border border-slate-200 bg-white p-8 md:p-10 text-center rounded-lg shadow-sm space-y-6">
          <div className="flex justify-center">
            <CheckCircle size={48} className="text-emerald-600" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Assessment Completed</h2>
            <p className="text-xs text-slate-600 font-mono mt-2 uppercase tracking-wider">
              Your responses have been securely recorded into the Quad Node Diagnostic Matrix.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 p-4 rounded text-left text-xs font-mono text-slate-500 leading-relaxed">
            // You may now close this browser tab. Your organization&apos;s diagnostic administrator will receive the consolidated readiness assessment upon completion of all stakeholder tracks.
          </div>
        </div>
      )}

      {/* COMMAND COCKPIT & DOSSIER VIEW */}
      {viewState === 'COCKPIT' && triangulation && (
        <div className="w-full max-w-[1600px] mx-auto text-left">
          <div className="mb-4 px-10 no-print flex justify-start">
            <button
              type="button"
              onClick={handleSystemReset}
              className="border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:border-slate-300 text-xs font-mono font-bold px-5 py-2.5 uppercase tracking-wider transition-colors cursor-pointer rounded-md shadow-sm"
            >
              ← Return to Setup Control
            </button>
          </div>

          <ForensicCommandCockpit
            companyName={triangulation.companyName}
            sector={triangulation.industry}
            metrics={alignedCockpitMetrics}
            completions={triangulation.completions}
            responses={triangulation.responses}
            onSelectSOW={() => setDossierTab('REMEDIATION')}
          />

          <div className="mx-10 my-8">
            <GovernanceSupplementView
              metrics={governanceMetrics}
              forensicAnalytics={governanceAnalytics}
              orgName={triangulation.companyName.replace(/_/g, ' ')}
            />
          </div>

          <div className="mt-8 mx-10 border border-slate-200 bg-white rounded-lg shadow-sm p-8 md:p-10 text-left">
            <div className="border-b border-slate-100 pb-5 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-3">
                <FileText size={22} className="text-slate-900 shrink-0" />
                <div>
                  <h3 className="text-lg font-mono font-bold uppercase tracking-wider text-slate-900 leading-none">
                    BMR Solutions // Explanatory Summary & Active SOW
                  </h3>
                  <span className="text-xs font-mono text-slate-500 block uppercase tracking-wider mt-1">
                    Companion Leave-Behind Document // Statement of Work Matrix
                  </span>
                </div>
              </div>

              <div className="flex bg-slate-100 p-1 border border-slate-200 rounded-md font-mono text-xs font-bold uppercase tracking-wider">
                <button
                  onClick={() => setDossierTab('METRICS')}
                  className={`px-4 py-2 transition-colors cursor-pointer rounded-sm ${dossierTab === 'METRICS' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  01 // Process Waste Tax Ledger
                </button>
                <button
                  onClick={() => setDossierTab('REMEDIATION')}
                  className={`px-4 py-2 transition-colors cursor-pointer rounded-sm ${dossierTab === 'REMEDIATION' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  02 // Level 2 Remediation Runbooks
                </button>
                <button
                  onClick={() => setDossierTab('INSPECTORATE')}
                  className={`px-4 py-2 transition-colors cursor-pointer rounded-sm ${dossierTab === 'INSPECTORATE' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  03 // Deployment Gate Specifications
                </button>
              </div>
            </div>

            {/* TAB 01: Process Waste Tax Ledger */}
            {dossierTab === 'METRICS' && (
              <div className="space-y-6">
                <p className="text-sm text-slate-600 font-sans leading-relaxed">
                  This framework maps live cross-persona diagnostic responses to identify risk vectors across engineering pipelines for <strong className="text-slate-900 font-bold">{companyName.replace(/_/g, ' ')}</strong>. Below is the itemized cost ledger of your operational waste profile.
                </p>

                <div className="border border-slate-200 rounded-md overflow-hidden font-mono text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-100 text-slate-700 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-4 font-bold">Cost Vector Category</th>
                        <th className="p-4 font-bold">Operational Friction Root Cause</th>
                        <th className="p-4 font-bold">Engineering Drag</th>
                        <th className="p-4 font-bold text-right">Annual Impact</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-4 font-bold text-slate-900">API Architecture & Pipeline Drift</td>
                        <td className="p-4 text-slate-600">Schema mutations without contract testing cause downstream failures.</td>
                        <td className="p-4 text-amber-700 font-bold">~4,800 Hrs/Yr</td>
                        <td className="p-4 text-right font-bold text-slate-900">${Math.round(alignedCockpitMetrics.annualSalaryLeakage * 0.45).toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td className="p-4 font-bold text-slate-900">Alert Fatigue & Manual Triage</td>
                        <td className="p-4 text-slate-600">Noisy telemetry and false positive alerts consume daily engineering cycles.</td>
                        <td className="p-4 text-amber-700 font-bold">~3,400 Hrs/Yr</td>
                        <td className="p-4 text-right font-bold text-slate-900">${Math.round(alignedCockpitMetrics.annualSalaryLeakage * 0.35).toLocaleString()}</td>
                      </tr>
                      <tr>
                        <td className="p-4 font-bold text-slate-900">Governance & Context Integrity Drift</td>
                        <td className="p-4 text-slate-600">Unmonitored prompt and payload ingestion creates repetitive compliance rework.</td>
                        <td className="p-4 text-amber-700 font-bold">~2,441 Hrs/Yr</td>
                        <td className="p-4 text-right font-bold text-slate-900">${Math.round(alignedCockpitMetrics.annualSalaryLeakage * 0.20).toLocaleString()}</td>
                      </tr>
                    </tbody>
                    <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold">
                      <tr>
                        <td colSpan={3} className="p-4 text-slate-900 uppercase">Total Consolidated Process Waste Tax</td>
                        <td className="p-4 text-right text-red-700 text-sm">${Math.round(alignedCockpitMetrics.annualSalaryLeakage).toLocaleString()}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 02: Remediation Runbooks & Final SOW */}
            {dossierTab === 'REMEDIATION' && (
              <div id="sow-section" className="space-y-8 font-sans scroll-mt-6">
                <div className="bg-slate-900 text-white p-6 rounded-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <span className="font-mono text-[10px] text-emerald-400 block font-bold uppercase tracking-wider">
                      // Active Remediation Statement of Work Matrix
                    </span>
                    <h4 className="text-xl font-extrabold tracking-tight mt-0.5">
                      Target Implementation SOW: {companyName.replace(/_/g, ' ')}
                    </h4>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs no-print">
                    <button
                      type="button"
                      onClick={() => typeof window !== 'undefined' && window.print()}
                      className="bg-white text-slate-900 px-4 py-2 font-bold uppercase tracking-wider rounded hover:bg-slate-100 transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                    >
                      <Printer size={14} /> Print SOW Contract
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 font-mono text-slate-700 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-4 font-bold">Phase</th>
                        <th className="p-4 font-bold">Remediation Scope</th>
                        <th className="p-4 font-bold">Technical Deliverables</th>
                        <th className="p-4 font-bold">Timeline</th>
                        <th className="p-4 font-bold">Resource Allocation</th>
                        <th className="p-4 font-bold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-4 font-mono font-bold text-slate-900 whitespace-nowrap">PHASE 01</td>
                        <td className="p-4 font-bold text-slate-900">
                          Pipeline Hardening & Schema Abstraction
                        </td>
                        <td className="p-4 text-slate-600 leading-relaxed">
                          Deploy strict OpenAPI schema validation gates and microservice circuit breakers across {companyName.replace(/_/g, ' ')} core systems.
                        </td>
                        <td className="p-4 font-mono text-slate-700 whitespace-nowrap">Weeks 1 – 3</td>
                        <td className="p-4 font-mono text-slate-700 whitespace-nowrap">Senior Data Eng + SecOps</td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <span className="bg-red-50 text-red-800 border border-red-200 font-mono text-[10px] font-bold px-2 py-1 rounded uppercase">
                            CRITICAL PRIORITY
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-4 font-mono font-bold text-slate-900 whitespace-nowrap">PHASE 02</td>
                        <td className="p-4 font-bold text-slate-900">
                          Telemetry Decoupling & Alarm Filtering
                        </td>
                        <td className="p-4 text-slate-600 leading-relaxed">
                          Implement Purview/DLP sensitivity tagging, suppress alert fatigue loops, and install audit trail logging for {companyName.replace(/_/g, ' ')}.
                        </td>
                        <td className="p-4 font-mono text-slate-700 whitespace-nowrap">Weeks 4 – 6</td>
                        <td className="p-4 font-mono text-slate-700 whitespace-nowrap">DevOps + Platform Lead</td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <span className="bg-slate-100 text-slate-600 border border-slate-200 font-mono text-[10px] font-bold px-2 py-1 rounded uppercase">
                            Queued
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-4 font-mono font-bold text-slate-900 whitespace-nowrap">PHASE 03</td>
                        <td className="p-4 font-bold text-slate-900">
                          Autonomous Governance & Deployment Gate Enforcement
                        </td>
                        <td className="p-4 text-slate-600 leading-relaxed">
                          Automate Purview data loss prevention policies, continuous model evaluation pipelines, and executive steering dashboards.
                        </td>
                        <td className="p-4 font-mono text-slate-700 whitespace-nowrap">Weeks 7 – 8</td>
                        <td className="p-4 font-mono text-slate-700 whitespace-nowrap">Enterprise Architect</td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <span className="bg-slate-100 text-slate-600 border border-slate-200 font-mono text-[10px] font-bold px-2 py-1 rounded uppercase">
                            Queued
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Dynamic Client Industry Regulatory Non-Compliance Standards Audit */}
                {(() => {
                  const resolvedInd = triangulation.industry;
                  const matchedOption = CLIENT_INDUSTRY_OPTIONS.find(o => o.value === resolvedInd);
                  const activeIndustryTitle = matchedOption?.label || "CROSS-SECTOR ENTERPRISE";

                  const dynamicAuditItems = computeRegulatoryAuditItems({
                    industry: resolvedInd,
                    responses: triangulation.responses,
                    isTierThreeExposure: alignedCockpitMetrics.isTierThreeExposure,
                    regulatoryAlertActive: alignedCockpitMetrics.regulatoryAlertActive,
                  });

                  return (
                    <div className="border border-slate-200 bg-slate-50 p-6 rounded-md font-sans">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4 pb-3 border-b border-slate-200">
                        <div>
                          <span className="font-mono text-xs text-slate-900 block font-bold uppercase tracking-wider">
                            // Regulatory Non-Compliance Standards Audit
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 uppercase tracking-tight block mt-0.5">
                            CLIENT INDUSTRY VERTICAL: {activeIndustryTitle.toUpperCase()} | TARGET: {companyName.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-red-700 bg-red-100 border border-red-200 px-2.5 py-1 rounded font-bold uppercase tracking-wider flex items-center gap-1">
                            <AlertTriangle size={12} /> {alignedCockpitMetrics.isTierThreeExposure ? 'TIER 3 STATUTORY RISK' : 'ACTIVE FIDUCIARY DEFICIENCIES'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3 font-mono text-xs">
                        {dynamicAuditItems.length === 0 ? (
                          <div className="text-slate-500 font-sans italic p-4 bg-white border border-slate-200 rounded">
                            No critical statutory non-compliance violations detected based on current assessment responses.
                          </div>
                        ) : (
                          dynamicAuditItems.map((item) => (
                            <div key={item.id} className="bg-white border border-slate-200 p-4 rounded-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="inline-block bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
                                    NON-COMPLIANT
                                  </span>
                                  <span className="text-slate-900 font-bold tracking-tight">
                                    {item.standard}
                                  </span>
                                  <span className="text-slate-400 text-[11px]">
                                    // {item.clause}
                                  </span>
                                </div>
                                <p className="text-slate-600 font-sans text-xs pt-1 leading-relaxed">
                                  {item.finding}
                                </p>
                              </div>

                              <div className="md:text-right shrink-0 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded text-[11px] font-sans text-slate-700 w-full md:w-auto">
                                <span className="font-mono text-[9px] font-bold text-slate-500 uppercase block mb-0.5 md:text-right">
                                  {item.remediationPhase} REMEDY GATE
                                </span>
                                <span className="font-medium text-slate-900">{item.statutoryRemedy}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className="bg-slate-900 text-white p-6 rounded-md space-y-3 font-sans no-print">
                  <div>
                    <span className="text-[10px] font-mono text-emerald-400 block font-bold uppercase tracking-wider">
                      // Stateless Deployable SOW Link Generator
                    </span>
                    <h5 className="text-sm font-extrabold uppercase mt-0.5">
                      Shareable Permanent SOW Token Interface
                    </h5>
                    <p className="text-xs text-slate-300 font-normal mt-1 leading-relaxed">
                      Copy this encrypted token to open or share this exact Statement of Work blueprint independently without requiring database session locks.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch gap-2 font-mono text-xs">
                    <input
                      type="text"
                      value={sowShareLink}
                      readOnly
                      onClick={(e) => (e.target as HTMLInputElement).select()}
                      className="flex-1 bg-slate-950 border border-slate-700 p-3 text-slate-300 font-mono text-[11px] rounded focus:outline-none truncate selection:bg-emerald-900 selection:text-emerald-300"
                    />
                    <button
                      type="button"
                      onClick={handleCopySOWLink}
                      className={`px-5 py-3 font-mono font-bold uppercase tracking-wider rounded flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer ${
                        copiedLink ? 'bg-emerald-600 text-white' : 'bg-emerald-700 text-white hover:bg-emerald-800'
                      }`}
                    >
                      {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                      {copiedLink ? 'COPIED' : 'COPY SOW LINK'}
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* TAB 03: Inspectorate Dossier */}
            {dossierTab === 'INSPECTORATE' && (
              <DiagnosticProvider
                initialOverrides={{
                  organizationName: triangulation.companyName,
                  sector: diagnosticProviderSector,
                  readinessScoreOverride: alignedCockpitMetrics.complianceScore,
                  processWasteTaxOverride: alignedCockpitMetrics.annualSalaryLeakage,
                  promiseGapExposureOverride: alignedCockpitMetrics.unhedgedLegalExposure,
                  rawResponses: triangulation.responses
                }}
              >
                <div className="space-y-8 font-sans">
                  <HeaderScopeBlock />
                  <MetricRelationshipHierarchyLine />
                  <BoardExecutiveBriefingBlock />
                  <QuadNodeSummaryMatrixTable />
                </div>
              </DiagnosticProvider>
            )}

            <div className="mt-8 pt-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-2 font-mono text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              <span>BMR Solutions &copy; 2026 // Pre-Automation Control Plane Diagnostic</span>
              <span>LEVEL 2 CONTROL PLANE // ZERO SYSTEM ACCESS</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
