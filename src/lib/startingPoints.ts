// Wording for "Suggested starting points". Used by the Governance tab and the PDF so both read the same.
// Nothing here is a measured limit: each point is for the client's team to set.
// The only figures are counts taken from the saved answers and the saved scope.

export const STARTING_POINTS = {
  heading: 'Suggested starting points',
  intro: 'These are starting points for discussion, not fixed limits. Your team should set each before automation goes live.',
  badge: 'Starting points only',
  signOff: 'Sign-off: chosen by your leadership team.',
  failure: "If rework or system changes exceed your team's limits, AI work should pause and the right people should be notified.",
  noScope: 'Scope numbers are not provided yet.',
};

export interface StartingPointCard {
  title: string;
  text: string;
}

export interface StartingPointInput {
  gaps: number | null;            // answers marked C or D, or null when no answers are recorded
  likelyHours: number | null;     // likely hours per year from the saved scope, or null when none is saved
  partialScope: boolean;          // true when some of the four activity lines have no figures
}

export function buildStartingPoints(input: StartingPointInput): StartingPointCard[] {
  const { gaps, likelyHours, partialScope } = input;

  const dataText =
    'Decide what sensitive data an AI tool may access, and when it must be stopped.' +
    (gaps !== null ? ` Start with the ${gaps} answers marked C or D in your evidence.` : '');

  const reworkBase = 'Decide how much repeat rework is acceptable before pausing.';
  const reworkText =
    likelyHours === null
      ? `${reworkBase} ${STARTING_POINTS.noScope}`
      : `${reworkBase} Your scope shows ${Math.round(likelyHours).toLocaleString()} hours per year now${partialScope ? ' for the lines provided' : ''}.`;

  return [
    { title: 'Data handling limit', text: dataText },
    {
      title: 'Change alert',
      text: 'Decide how many unexpected changes in connected systems are allowed before pausing AI work. Set this with your technical team.',
    },
    { title: 'Rework limit', text: reworkText },
  ];
}

// Reads the saved scope the same way the cockpit does.
export function startingPointInputFrom(
  evidence: { gaps: number } | null | undefined,
  capstone: any | null | undefined
): StartingPointInput {
  const likely = capstone?.result?.totalHoursPerYear?.likely;
  const withHours = capstone?.result?.activitiesWithHours;
  return {
    gaps: evidence ? evidence.gaps : null,
    likelyHours: typeof likely === 'number' && likely > 0 ? likely : null,
    partialScope: typeof withHours === 'number' ? withHours < 4 : false,
  };
}
