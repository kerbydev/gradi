import { isValidNumericGrade } from '@/services/constants';
import type {
  Assessment,
  AssessmentCategory,
  GradingRule,
  GwaSubjectItem,
  GwaSummary,
  NonNumericStatus,
  Subject,
  SubjectStanding,
  TargetPlanResult,
} from '@/types/gradi';

export function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getAssessmentWeightForSave(
  weightingMode: Subject['weighting_mode'],
  customShareEnabled: boolean,
  enteredWeight: number,
): number {
  return weightingMode === 'category' && !customShareEnabled
    ? 0
    : enteredWeight;
}

export function getEqualAssessmentShares(count: number): number[] {
  if (!Number.isInteger(count) || count < 1) return [];
  const baseCents = Math.floor(10_000 / count);
  const extraCents = 10_000 - baseCents * count;
  return Array.from(
    { length: count },
    (_, index) => (baseCents + (index < extraCents ? 1 : 0)) / 100,
  );
}

export function computeAssessmentPercentage(
  assessment: Pick<
    Assessment,
    'input_method' | 'score' | 'total_points' | 'percentage'
  >,
): number | null {
  if (assessment.input_method === 'raw') {
    if (
      assessment.score === null ||
      assessment.total_points === null ||
      assessment.total_points <= 0 ||
      assessment.score < 0 ||
      assessment.score > assessment.total_points
    ) {
      return null;
    }
    return roundTo2((assessment.score / assessment.total_points) * 100);
  }

  if (
    assessment.percentage === null ||
    Number.isNaN(assessment.percentage) ||
    assessment.percentage < 0 ||
    assessment.percentage > 100
  ) {
    return null;
  }
  return roundTo2(assessment.percentage);
}

export function getEffectiveAssessmentWeights(
  subject: Subject,
  categories: AssessmentCategory[],
  assessments: Assessment[],
): Map<string, number> {
  const map = new Map<string, number>();
  if (subject.weighting_mode === 'individual') {
    for (const a of assessments) {
      map.set(a.id, a.weight);
    }
    return map;
  }

  const catById = new Map(categories.map((c) => [c.id, c]));
  const itemsByCat = new Map<string, Assessment[]>();
  for (const a of assessments) {
    const arr = itemsByCat.get(a.category_id) ?? [];
    arr.push(a);
    itemsByCat.set(a.category_id, arr);
  }
  for (const a of assessments) {
    const cat = catById.get(a.category_id);
    const catWeight = cat ? cat.weight : 0;
    const members = itemsByCat.get(a.category_id) ?? [];
    const relSum = members.reduce((sum, item) => sum + item.weight, 0);
    if (members.length > 0 && relSum === 0) {
      map.set(a.id, catWeight / members.length);
    } else {
      map.set(a.id, (catWeight * a.weight) / 100);
    }
  }
  return map;
}

export function computeSubjectStanding(
  subject: Subject,
  categories: AssessmentCategory[],
  assessments: Assessment[],
): SubjectStanding {
  const effectiveWeights = getEffectiveAssessmentWeights(
    subject,
    categories,
    assessments,
  );

  let completedWeight = 0;
  let remainingAssessmentWeight = 0;
  let earnedContribution = 0;
  let completedAssessments = 0;

  for (const a of assessments) {
    const effWeight = effectiveWeights.get(a.id) ?? 0;
    const pct = computeAssessmentPercentage(a);
    if (a.is_completed && pct !== null) {
      completedAssessments += 1;
      completedWeight += effWeight;
      earnedContribution += (pct * effWeight) / 100;
    } else {
      remainingAssessmentWeight += effWeight;
    }
  }

  const weightWarnings: string[] = [];
  const categorySummaries: SubjectStanding['categorySummaries'] = {};

  let configuredWeight = completedWeight + remainingAssessmentWeight;

  if (subject.weighting_mode === 'category') {
    const totalCategoryWeight = categories.reduce((sum, c) => sum + c.weight, 0);
    configuredWeight = totalCategoryWeight;

    if (categories.length > 0 && Math.abs(totalCategoryWeight - 100) > 0.01) {
      weightWarnings.push(
        `Category weights currently total ${roundTo2(totalCategoryWeight)}% instead of 100%. Adjust your groups so your final percentage is accurate.`,
      );
    }

    let unassignedCategoryWeight = 0;
    for (const cat of categories) {
      const catItems = assessments.filter((a) => a.category_id === cat.id);
      const relSum = catItems.reduce((sum, a) => sum + a.weight, 0);
      const equalWeights = catItems.length > 0 && relSum === 0;
      const equalRelWeight = equalWeights ? 100 / catItems.length : 0;
      let catEarned = 0;
      let catCompletedRel = 0;

      for (const a of catItems) {
        const pct = computeAssessmentPercentage(a);
        const relWeight = equalWeights ? equalRelWeight : a.weight;
        if (a.is_completed && pct !== null) {
          catCompletedRel += relWeight;
          catEarned += (pct * relWeight) / 100;
        }
      }

      const isRelativeWeightValid =
        catItems.length === 0 || equalWeights || Math.abs(relSum - 100) <= 0.01;

      if (catItems.length > 0 && !equalWeights && Math.abs(relSum - 100) > 0.01) {
        weightWarnings.push(
          `Items in "${cat.name}" add up to ${roundTo2(relSum)}% instead of 100%.`,
        );
      }

      if (catItems.length === 0) {
        unassignedCategoryWeight += cat.weight;
      } else if (!equalWeights && relSum < 100) {
        unassignedCategoryWeight += (cat.weight * (100 - relSum)) / 100;
      }

      categorySummaries[cat.id] = {
        categoryId: cat.id,
        relativeWeightSum: equalWeights ? 100 : roundTo2(relSum),
        completedRelativeWeight: roundTo2(catCompletedRel),
        currentAverage:
          catCompletedRel > 0
            ? roundTo2((catEarned / catCompletedRel) * 100)
            : null,
        isRelativeWeightValid,
      };
    }

    remainingAssessmentWeight += unassignedCategoryWeight;
  } else {
    if (assessments.length > 0 && Math.abs(configuredWeight - 100) > 0.01) {
      weightWarnings.push(
        `Assessment weights currently total ${roundTo2(configuredWeight)}% instead of 100%.`,
      );
    }
  }

  const remainingWeight = roundTo2(Math.max(0, remainingAssessmentWeight));
  const completedWeightRounded = roundTo2(completedWeight);
  const configuredRounded = roundTo2(configuredWeight);
  const unconfiguredWeight = roundTo2(Math.max(0, 100 - configuredRounded));
  const earnedRounded = roundTo2(earnedContribution);

  const currentAverage =
    completedWeight > 0
      ? roundTo2((earnedContribution / completedWeight) * 100)
      : null;

  const projectedPercentage =
    currentAverage !== null
      ? roundTo2(
          earnedContribution + (currentAverage * remainingWeight) / 100,
        )
      : null;

  const isWeightTotalValid =
    Math.abs(configuredRounded - 100) <= 0.01 &&
    weightWarnings.length === 0;

  return {
    currentAverage,
    earnedContribution: earnedRounded,
    completedWeight: completedWeightRounded,
    remainingWeight,
    configuredWeight: configuredRounded,
    unconfiguredWeight,
    projectedPercentage,
    totalAssessments: assessments.length,
    completedAssessments,
    isWeightTotalValid,
    weightWarnings,
    categorySummaries,
  };
}

export function computeTargetPlan(
  standing: SubjectStanding,
  targetPercentRaw: number | string,
): TargetPlanResult {
  const target = Number(targetPercentRaw);
  const weightsIncomplete = Math.abs(standing.configuredWeight - 100) > 0.01;

  if (
    targetPercentRaw === '' ||
    Number.isNaN(target) ||
    target < 0 ||
    target > 100
  ) {
    return {
      status: 'invalid_target',
      requiredAverage: null,
      remainingWeight: standing.remainingWeight,
      earnedContribution: standing.earnedContribution,
      weightsIncomplete,
      configuredWeight: standing.configuredWeight,
      message: 'Enter a target percentage between 0% and 100%.',
    };
  }

  if (standing.remainingWeight <= 0.001) {
    if (standing.earnedContribution >= target && standing.completedWeight > 0) {
      return {
        status: 'achieved',
        requiredAverage: 0,
        remainingWeight: 0,
        earnedContribution: standing.earnedContribution,
        weightsIncomplete,
        configuredWeight: standing.configuredWeight,
        message: `You have already reached ${target.toFixed(2)}% with ${standing.earnedContribution.toFixed(2)}% earned.`,
      };
    }
    return {
      status: 'no_remaining',
      requiredAverage: null,
      remainingWeight: 0,
      earnedContribution: standing.earnedContribution,
      weightsIncomplete,
      configuredWeight: standing.configuredWeight,
      message:
        'There are no uncompleted weighted assessments left to improve this score.',
    };
  }

  const neededContribution = target - standing.earnedContribution;
  if (neededContribution <= 0) {
    return {
      status: 'achieved',
      requiredAverage: 0,
      remainingWeight: standing.remainingWeight,
      earnedContribution: standing.earnedContribution,
      weightsIncomplete,
      configuredWeight: standing.configuredWeight,
      message: `Goal locked in! You already earned ${standing.earnedContribution.toFixed(2)}%, which meets your ${target.toFixed(2)}% target.`,
    };
  }

  const requiredAverage = roundTo2(
    (neededContribution / standing.remainingWeight) * 100,
  );

  if (requiredAverage > 100) {
    return {
      status: 'impossible',
      requiredAverage,
      remainingWeight: standing.remainingWeight,
      earnedContribution: standing.earnedContribution,
      weightsIncomplete,
      configuredWeight: standing.configuredWeight,
      message: `To reach ${target.toFixed(2)}%, you would need ${requiredAverage.toFixed(2)}% on the remaining ${standing.remainingWeight.toFixed(2)}% — which is above 100%.`,
    };
  }

  return {
    status: 'achievable',
    requiredAverage,
    remainingWeight: standing.remainingWeight,
    earnedContribution: standing.earnedContribution,
    weightsIncomplete,
    configuredWeight: standing.configuredWeight,
    message: `You need an average of ${requiredAverage.toFixed(2)}% across your remaining ${standing.remainingWeight.toFixed(2)}% of coursework.`,
  };
}

export function computeWhatIfProjection(
  subject: Subject,
  categories: AssessmentCategory[],
  assessments: Assessment[],
  standing: SubjectStanding,
  whatIfScores: Record<string, string>,
): {
  projectedWithPace: number | null;
  projectedMinimumFloor: number;
  filledCount: number;
  uncompletedWeighted: Array<{
    assessment: Assessment;
    effectiveWeight: number;
    categoryName: string;
  }>;
} {
  const effectiveWeights = getEffectiveAssessmentWeights(
    subject,
    categories,
    assessments,
  );
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const uncompletedWeighted: Array<{
    assessment: Assessment;
    effectiveWeight: number;
    categoryName: string;
  }> = [];

  let whatIfContribution = 0;
  let filledWeight = 0;
  let filledCount = 0;

  for (const a of assessments) {
    const pct = computeAssessmentPercentage(a);
    const effWeight = effectiveWeights.get(a.id) ?? 0;
    if (!(a.is_completed && pct !== null) && effWeight > 0) {
      uncompletedWeighted.push({
        assessment: a,
        effectiveWeight: roundTo2(effWeight),
        categoryName: catMap.get(a.category_id) ?? 'General',
      });

      const rawVal = whatIfScores[a.id];
      if (rawVal !== undefined && rawVal.trim() !== '') {
        const num = Number(rawVal);
        if (!Number.isNaN(num) && num >= 0 && num <= 100) {
          whatIfContribution += (num * effWeight) / 100;
          filledWeight += effWeight;
          filledCount += 1;
        }
      }
    }
  }

  const minimumFloor = roundTo2(standing.earnedContribution + whatIfContribution);
  const unfilledRemaining = Math.max(0, standing.remainingWeight - filledWeight);
  const pace = standing.currentAverage ?? 0;

  const hasAnySignal = standing.completedWeight > 0 || filledCount > 0;
  const projectedWithPace = hasAnySignal
    ? roundTo2(
        standing.earnedContribution +
          whatIfContribution +
          (standing.currentAverage !== null
            ? (pace * unfilledRemaining) / 100
            : 0),
      )
    : null;

  return {
    projectedWithPace,
    projectedMinimumFloor: minimumFloor,
    filledCount,
    uncompletedWeighted,
  };
}

export function mapPercentageToGrade(
  percentage: number | null,
  rules: GradingRule[],
): number | null {
  if (percentage === null || Number.isNaN(percentage)) return null;
  const rounded = roundTo2(percentage);
  const sorted = [...rules].sort((a, b) => b.min_percent - a.min_percent);
  const match = sorted.find(
    (r) => rounded >= r.min_percent && rounded <= r.max_percent,
  );
  if (match) return match.grade;
  const inclusiveMatch = sorted.find(
    (r) =>
      rounded >= r.min_percent - 0.005 && rounded <= r.max_percent + 0.005,
  );
  return inclusiveMatch ? inclusiveMatch.grade : null;
}

export function calculateGwaSummary(
  subjects: Subject[],
  whatIfOverrides?: Record<
    string,
    { grade: number | null; status: NonNumericStatus | null }
  >,
): GwaSummary {
  let weightedSum = 0;
  let countedUnits = 0;
  let uncountedUnits = 0;
  let countedSubjectCount = 0;
  let uncountedSubjectCount = 0;

  const items: GwaSubjectItem[] = [];
  const excludedItems: GwaSubjectItem[] = [];

  for (const subject of subjects) {
    const override = whatIfOverrides?.[subject.id];
    const hasOverride =
      override !== undefined &&
      (override.grade !== null || override.status !== null);

    const effectiveGrade = hasOverride
      ? override.grade
      : subject.final_grade;
    const effectiveStatus = hasOverride
      ? override.status
      : subject.final_status;

    let exclusionReason: string | null = null;
    if (!subject.counts_in_gwa) {
      exclusionReason = "Excluded by subject's GWA setting";
    } else if (!(subject.units > 0)) {
      exclusionReason = 'Units must be > 0';
    } else if (effectiveStatus !== null) {
      exclusionReason = `Final status: ${effectiveStatus}`;
    } else if (!isValidNumericGrade(effectiveGrade)) {
      exclusionReason = 'No valid numeric final grade is saved';
    }

    const isCounted = exclusionReason === null && effectiveGrade !== null;

    if (isCounted && effectiveGrade !== null) {
      weightedSum += effectiveGrade * subject.units;
      countedUnits += subject.units;
      countedSubjectCount += 1;
    } else {
      uncountedUnits += subject.units;
      uncountedSubjectCount += 1;
    }

    const item: GwaSubjectItem = {
      subject,
      effectiveGrade,
      effectiveStatus,
      isOverridden: hasOverride,
      isCounted,
      exclusionReason,
    };
    items.push(item);
    if (!isCounted) {
      excludedItems.push(item);
    }
  }

  const gwa = countedUnits > 0 ? weightedSum / countedUnits : null;

  return {
    gwa,
    countedUnits: roundTo2(countedUnits),
    uncountedUnits: roundTo2(uncountedUnits),
    countedSubjectCount,
    uncountedSubjectCount,
    items,
    excludedItems,
  };
}
