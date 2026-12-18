export type Locale='ar'|'en';
export type CaseStatus='submitted'|'analyzed'|'reviewed'|'needs_more_evidence';
export type RefereeCase={id:string;title:string;match_context:string|null;incident_description:string;competition:string|null;minute:number|null;status:CaseStatus;created_at:string};
export type AdvisoryAnalysis={summary:string;applicable_law:string;facts_assumed:string[];missing_evidence:string[];reasoning:string[];outcome:string;confidence:'low'|'medium'|'high';citations:{source_title:string;source_url:string;pinpoint:string}[];disclaimer:string};
