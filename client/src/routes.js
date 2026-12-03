// Path builders for routes registered in router.jsx.

const enc = encodeURIComponent;

export const executiveRoutes = {
  home: '/executive',
  newCampaign: '/executive/campaigns/new',
  campaign: (campaignId) => `/executive/campaigns/${enc(campaignId)}`,
  interviewSetup: (campaignId) =>
    `/executive/campaigns/${enc(campaignId)}/interview-setup`,
  review: (campaignId) =>
    `/executive/campaigns/${enc(campaignId)}/applications`,
  schedule: (campaignId) => `/executive/campaigns/${enc(campaignId)}/schedule`,
  results: (campaignId) => `/executive/campaigns/${enc(campaignId)}/results`,
};

export const applicantRoutes = {
  home: '/applicant',
  application: (applicationId) =>
    `/applicant/applications/${enc(applicationId)}`,
  notifications: '/applicant/notifications',
  apply: (campaignId, positionId) =>
    `/campaigns/${enc(campaignId)}/apply${positionId ? `?positionId=${enc(positionId)}` : ''}`,
};

export const publicRoutes = {
  home: '/',
  campaign: (campaignId) => `/campaigns/${enc(campaignId)}`,
  signIn: '/signin',
};
