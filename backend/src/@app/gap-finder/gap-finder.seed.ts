/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql';
import {
  buildCronStampKeys,
  GAP_FINDER_CRON_STAMP_JOB,
} from '@app/gap-finder/shared/services/gap-finder-cron-stamp';

export const boundedContexts = [
  {
    id: '9095f910-64d1-5ca5-948a-b164f7434aee',
    name: 'GapFinder',
    root: 'gap-finder',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: '7cfc66a3-b33f-5e3b-8ba0-4a391cee68b3',
    name: 'gapFinder.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },

  /* #region gapFinder.company */
  {
    id: 'e91dd19f-d511-5e33-92f9-817962667b00',
    name: 'gapFinder.company.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'ada1a1df-e87f-531c-8d33-54ba6b5f8930',
    name: 'gapFinder.company.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '738281f8-99c7-59a8-9a02-413b80a12480',
    name: 'gapFinder.company.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd2a33fdb-3c4f-50d8-b2d8-326f656f612b',
    name: 'gapFinder.company.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'a4070654-0657-513c-bb5c-5a0fe36917b3',
    name: 'gapFinder.company.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'e2d39f90-f3d7-55a4-8092-1dec6a69d58e',
    name: 'gapFinder.company.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.company */

  /* #region gapFinder.tickerHistory */
  {
    id: '8c6287d3-c5cd-56e4-bb51-1a6a73c7c239',
    name: 'gapFinder.tickerHistory.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'baa49e96-be99-5832-9e03-df375f87f86b',
    name: 'gapFinder.tickerHistory.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '9008b45f-396b-5fe8-8151-8c56564fabc2',
    name: 'gapFinder.tickerHistory.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'b33a3603-d2e4-503a-a6e6-0fc2a64a2a15',
    name: 'gapFinder.tickerHistory.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'ab9e4a21-6a58-59d0-b8ce-e1a591cefbd4',
    name: 'gapFinder.tickerHistory.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '8f011187-1018-5470-9a18-9bc7edb81c17',
    name: 'gapFinder.tickerHistory.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.tickerHistory */

  /* #region gapFinder.peerGroup */
  {
    id: '148044c8-105f-51aa-b18e-db7d4699676f',
    name: 'gapFinder.peerGroup.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'a9674656-846c-5d08-aff0-b77f96f4ff1c',
    name: 'gapFinder.peerGroup.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '98f7db39-d4c9-5e50-828a-f739b199a672',
    name: 'gapFinder.peerGroup.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '45c7a697-43a2-5e31-b298-051fdd314534',
    name: 'gapFinder.peerGroup.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd4a78f8d-b5c7-5c35-8fa2-89f501911b89',
    name: 'gapFinder.peerGroup.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '09961023-d359-5b95-a1e9-b95e223b43af',
    name: 'gapFinder.peerGroup.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.peerGroup */

  /* #region gapFinder.annualFinancial */
  {
    id: '4a8479de-9b02-5c1f-b8b3-c8520de0dcfd',
    name: 'gapFinder.annualFinancial.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd7f77195-28a8-55be-bf87-3ebcce0c029a',
    name: 'gapFinder.annualFinancial.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'a76a8bfc-bb30-549e-88a5-bf9e0d54314c',
    name: 'gapFinder.annualFinancial.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd4d2c74b-ece8-5649-8ca1-2477cc25ad93',
    name: 'gapFinder.annualFinancial.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd54d6463-0798-594b-b067-8588beee509b',
    name: 'gapFinder.annualFinancial.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '222f82e9-e260-5f3f-8e0f-26516b6ebd5d',
    name: 'gapFinder.annualFinancial.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.annualFinancial */

  /* #region gapFinder.analystEstimate */
  {
    id: '3d62a658-8f68-57f9-a3f5-c25dd62ef19f',
    name: 'gapFinder.analystEstimate.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '2c006eff-ddf4-5046-8495-f57e8c8812f2',
    name: 'gapFinder.analystEstimate.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '8c7279f2-705d-5621-b84f-c50558f9f7ab',
    name: 'gapFinder.analystEstimate.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'f17a6635-7ee3-5414-901e-f0654107c62b',
    name: 'gapFinder.analystEstimate.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '958f5409-ff00-538a-8e72-b44bd361f95d',
    name: 'gapFinder.analystEstimate.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '66b3f755-cfe6-5312-b8ae-9377b3c37894',
    name: 'gapFinder.analystEstimate.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.analystEstimate */

  /* #region gapFinder.marketShare */
  {
    id: '07d24a88-38aa-51b4-85f2-d5098fd46b60',
    name: 'gapFinder.marketShare.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'bcc040da-4cf5-5b0b-bba1-a884c3c6e46e',
    name: 'gapFinder.marketShare.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '0a0272ff-9db4-53b7-b915-933217acc88a',
    name: 'gapFinder.marketShare.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '09567326-c181-52a5-97a9-f4bc21e9a03e',
    name: 'gapFinder.marketShare.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '8377e2b3-341c-591f-ab9e-ca057c5aced0',
    name: 'gapFinder.marketShare.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '002f0c51-18ae-5052-a5ad-30687b9591c1',
    name: 'gapFinder.marketShare.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.marketShare */

  /* #region gapFinder.sentimentSnapshot */
  {
    id: 'c542e053-c2eb-59d5-b51f-8263f9935e07',
    name: 'gapFinder.sentimentSnapshot.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'ab41620f-ffe6-525e-a2bb-94dbed69fbbc',
    name: 'gapFinder.sentimentSnapshot.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '968edc06-8965-5a1b-bb5b-cfa21ff44258',
    name: 'gapFinder.sentimentSnapshot.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'a67b23de-5729-57a3-962f-e936fa971c61',
    name: 'gapFinder.sentimentSnapshot.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '14f338b8-8477-570a-bd90-bcd8a50fef44',
    name: 'gapFinder.sentimentSnapshot.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '85f81d56-e6a3-5cf4-9be9-559d722d11fa',
    name: 'gapFinder.sentimentSnapshot.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.sentimentSnapshot */

  /* #region gapFinder.study */
  {
    id: 'ed4e58ef-175f-55b2-b73b-4baa83604319',
    name: 'gapFinder.study.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '1cab68d0-1a9c-5c74-9246-840953647807',
    name: 'gapFinder.study.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '376d570e-86ae-55df-8093-83b2a94a1c87',
    name: 'gapFinder.study.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '0114ca45-4513-5560-8a2d-3bc9ec390377',
    name: 'gapFinder.study.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '188132fd-3001-53d5-94b6-dd1bf45e749a',
    name: 'gapFinder.study.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'e55816b1-4160-52ef-883b-eddf3175fa2e',
    name: 'gapFinder.study.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.study */

  /* #region gapFinder.studyRun */
  {
    id: '76f1f377-f8f8-52e2-940a-6bd0c83c0acf',
    name: 'gapFinder.studyRun.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd04fb270-690a-563e-96cc-b7b700b3430f',
    name: 'gapFinder.studyRun.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '013bcd90-e3d2-5d53-951a-45885833b998',
    name: 'gapFinder.studyRun.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'bc001275-df68-58a0-8257-bb2f716b8291',
    name: 'gapFinder.studyRun.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '07c0f2c3-719d-5fe0-866b-5a96201a984c',
    name: 'gapFinder.studyRun.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '31b049a9-f5ad-5e84-b393-63d7cde0fb46',
    name: 'gapFinder.studyRun.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.studyRun */

  /* #region gapFinder.specialSituation */
  {
    id: 'fb8e51ae-91f9-540c-bb59-b3bcd4392228',
    name: 'gapFinder.specialSituation.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '2ad08b97-ce1f-54f7-8926-880b84b880d9',
    name: 'gapFinder.specialSituation.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '4ee2ab65-58e5-5f37-97ed-67144e93369a',
    name: 'gapFinder.specialSituation.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '594604c7-58ce-58a2-97c2-4e32b848a5bb',
    name: 'gapFinder.specialSituation.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '10b10266-266c-5464-8a6b-30d62b41c879',
    name: 'gapFinder.specialSituation.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'e334fffe-1ffc-5cef-bb2a-42780cd4c120',
    name: 'gapFinder.specialSituation.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.specialSituation */

  /* #region gapFinder.investmentIdea */
  {
    id: '6d1dcc75-8d4f-5f21-9039-500dbf196efb',
    name: 'gapFinder.investmentIdea.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '6ad74e68-d3c3-5b13-903e-abc245eaefeb',
    name: 'gapFinder.investmentIdea.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '57eff9f5-108c-5994-9c43-d737825f01e3',
    name: 'gapFinder.investmentIdea.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '79eb915e-ba83-5f0d-94fe-66f47c8963c3',
    name: 'gapFinder.investmentIdea.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'c587bb8f-acc1-58c0-91ac-d2a5b8370a72',
    name: 'gapFinder.investmentIdea.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'e24c9e04-a7bb-5f95-9144-3990b2ceabf1',
    name: 'gapFinder.investmentIdea.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.investmentIdea */

  /* #region gapFinder.decision */
  {
    id: 'a2d6897e-f2f3-5ac7-972c-80210ac8b382',
    name: 'gapFinder.decision.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '48b865b4-60b7-5a3e-bea1-c6ad55d36100',
    name: 'gapFinder.decision.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '7c86e552-bc2f-5e70-8395-c8f0d58162c6',
    name: 'gapFinder.decision.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '72fd34c8-645e-55c6-9f9d-7c5a50998418',
    name: 'gapFinder.decision.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '6bb6f5e4-ca0a-565d-9d5f-6a14280983c5',
    name: 'gapFinder.decision.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '5bf71021-77bd-505d-b0cf-a0e26686dbf3',
    name: 'gapFinder.decision.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.decision */

  /* #region gapFinder.decisionReview */
  {
    id: '46272b16-30ef-5bca-8377-e59cdbb338eb',
    name: 'gapFinder.decisionReview.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'f10c5f4e-0c7d-5d9f-aeaf-e669f2a64533',
    name: 'gapFinder.decisionReview.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'ca95c507-26de-54a2-9a8c-5e28e2a7e0a7',
    name: 'gapFinder.decisionReview.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '059dcd3c-606d-51c4-9c92-77e29ab65df9',
    name: 'gapFinder.decisionReview.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'fb739d43-ef85-5643-bbd9-497c1c1ae282',
    name: 'gapFinder.decisionReview.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '7a98f8ab-af27-553a-b40a-62edc85e74f6',
    name: 'gapFinder.decisionReview.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.decisionReview */

  /* #region gapFinder.watchlistItem */
  {
    id: '288d4bbf-bc73-584e-bb49-d469e647d9d7',
    name: 'gapFinder.watchlistItem.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'f344541a-661c-5ca3-ad29-f3dbfef7c55c',
    name: 'gapFinder.watchlistItem.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'ac899eea-cc8e-56d1-8a3a-76136089b97d',
    name: 'gapFinder.watchlistItem.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '13fe4307-2b3f-5f4d-bd0f-f8c5a9feb314',
    name: 'gapFinder.watchlistItem.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'a5b7dea9-fe8b-560a-ab75-89b1521fe39a',
    name: 'gapFinder.watchlistItem.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd1bed29c-7eaf-53cb-a7e2-3e16082e83fd',
    name: 'gapFinder.watchlistItem.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.watchlistItem */

  /* #region gapFinder.position */
  {
    id: '3e046916-3dd0-58ca-a8aa-8b56062816e4',
    name: 'gapFinder.position.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'c5ab10c5-b4fe-580d-8568-57e5a4677f90',
    name: 'gapFinder.position.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '623f3c0f-4a64-5c5b-a482-50a182d1c57d',
    name: 'gapFinder.position.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '7d801be7-97b0-5679-8397-bcfd9c1e9934',
    name: 'gapFinder.position.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'b9f080cc-0c6a-593a-8dd6-e3d89d54f607',
    name: 'gapFinder.position.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '5a9f8043-7376-5fc7-b533-03edb8031669',
    name: 'gapFinder.position.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.position */

  /* #region gapFinder.positionEvent */
  {
    id: '74b6607e-a7c5-57d1-b127-c76c5473d0c2',
    name: 'gapFinder.positionEvent.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '8046631f-dcb6-52c3-8b53-a3807a0680cc',
    name: 'gapFinder.positionEvent.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '28e465d1-9ba7-56fc-83fc-f2fb3142d07c',
    name: 'gapFinder.positionEvent.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '3c7a0e05-3cd2-52d9-8099-8b851c501e96',
    name: 'gapFinder.positionEvent.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'dc9abd6b-7e6d-50e2-90e3-6d270116f50a',
    name: 'gapFinder.positionEvent.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'c1c53c42-5292-539b-9f70-0e1b927b3a3b',
    name: 'gapFinder.positionEvent.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.positionEvent */

  /* #region gapFinder.backtestRun */
  {
    id: '9710f9bd-5631-5abd-85e1-aba5bff24b0b',
    name: 'gapFinder.backtestRun.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '6834b6e4-06b6-5fc1-9038-9dc834b74578',
    name: 'gapFinder.backtestRun.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '1164ef32-bb27-585a-971a-61181ffb1bf0',
    name: 'gapFinder.backtestRun.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '0a0118b8-722c-5a85-b264-851f3ce73b1e',
    name: 'gapFinder.backtestRun.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'a6245c4a-0969-5e8d-a076-961d3d2890a7',
    name: 'gapFinder.backtestRun.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'e0e4aced-814c-5790-99ec-d4a344adc392',
    name: 'gapFinder.backtestRun.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.backtestRun */

  /* #region gapFinder.backtestResult */
  {
    id: '370a0750-1e96-5ea7-a6b6-4e98fa231bd6',
    name: 'gapFinder.backtestResult.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '334cea52-07eb-5d2b-9cea-768ee7a8c113',
    name: 'gapFinder.backtestResult.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '8f1020c0-032b-5831-ade3-2ebc5b218b06',
    name: 'gapFinder.backtestResult.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '35843a85-e4cc-5cfa-8992-6c9491050974',
    name: 'gapFinder.backtestResult.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '94703985-6b96-5311-921e-c96d59e91418',
    name: 'gapFinder.backtestResult.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd355d701-1bfc-5deb-8854-363e817255f8',
    name: 'gapFinder.backtestResult.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.backtestResult */

  /* #region gapFinder.aiUsage */
  {
    id: '1915cc62-3150-57b7-a9cb-938a398f5b1f',
    name: 'gapFinder.aiUsage.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '10dc135d-f64f-5227-a4dc-de2c4ab1cf72',
    name: 'gapFinder.aiUsage.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'fd531490-542a-520d-8d6e-62aec2289a7d',
    name: 'gapFinder.aiUsage.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'e58f3d0f-e38b-51af-ade5-dfa07db5a2e4',
    name: 'gapFinder.aiUsage.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'c1c99db5-96cf-5051-85ad-7bdeb9cbdfc4',
    name: 'gapFinder.aiUsage.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '80b6e207-5efd-52bb-9056-58409bbbc116',
    name: 'gapFinder.aiUsage.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.aiUsage */

  /* #region gapFinder.aiPrice */
  {
    id: '3b4dbdf5-d8bf-58ec-9d42-9a3a796a5cd7',
    name: 'gapFinder.aiPrice.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'b5539711-6aa4-53ae-94ca-f2f3680ce3a4',
    name: 'gapFinder.aiPrice.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'b0866be2-d0d4-5def-963e-ca0299d1cdd3',
    name: 'gapFinder.aiPrice.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'b41b8d3d-08b4-549b-b54c-5ba25bcd0585',
    name: 'gapFinder.aiPrice.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'af4f677e-d951-5b47-8f18-3f39b48dbc41',
    name: 'gapFinder.aiPrice.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'a28f6ea2-c8a6-526f-b146-c69df0ae5a8b',
    name: 'gapFinder.aiPrice.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.aiPrice */

  /* #region gapFinder.aiTaskConfig */
  {
    id: '3c9dbc47-8ed3-5c1d-a945-8bf485536091',
    name: 'gapFinder.aiTaskConfig.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd080f04e-30ca-5f54-a740-d8d985860a8b',
    name: 'gapFinder.aiTaskConfig.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '29a6bfd2-564a-5a6d-bf4d-088f13f04304',
    name: 'gapFinder.aiTaskConfig.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'c7b64746-bd3a-5ef0-8f2e-6fbc92f69099',
    name: 'gapFinder.aiTaskConfig.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '9995b6f7-d4b9-5585-92fa-686436ec769a',
    name: 'gapFinder.aiTaskConfig.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '5a8f54cd-d8de-56ff-b525-bd4d6e5cb7d6',
    name: 'gapFinder.aiTaskConfig.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.aiTaskConfig */

  /* #region gapFinder.sourceRegistry */
  {
    id: 'cd12b15e-55e5-5b8a-9df2-f8f362d7ddd3',
    name: 'gapFinder.sourceRegistry.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'b71dff3b-86c3-594a-9d85-682489cdc935',
    name: 'gapFinder.sourceRegistry.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '0df2c82c-2b9c-5f4e-8dd3-3c9d2f0c3ede',
    name: 'gapFinder.sourceRegistry.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'ffea9fd0-f97b-56b3-9d99-20b4a2a2e7b8',
    name: 'gapFinder.sourceRegistry.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '18d6c77f-299d-5cfb-bb99-4f35c97ca153',
    name: 'gapFinder.sourceRegistry.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '6b39d337-b096-5963-abe4-e32b87d4516b',
    name: 'gapFinder.sourceRegistry.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.sourceRegistry */

  /* #region gapFinder.ingestion — MANUALLY MAINTAINED, re-apply after regen (hand-written flow, add-gap-finder-source-ingestion) */
  {
    id: '4a97db43-3b7e-4bd7-8cdf-dd11aab72466',
    name: 'gapFinder.ingestion.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '87a87345-e0c5-4d2b-9012-e6dfc831c198',
    name: 'gapFinder.ingestion.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.ingestion */

  /* #region gapFinder.ingestionQuarantine */
  {
    id: 'cb4538ee-b3fd-56e9-9f79-0b463ed1da40',
    name: 'gapFinder.ingestionQuarantine.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '4fcd778e-20e7-560d-ac31-1a44ca6e50a8',
    name: 'gapFinder.ingestionQuarantine.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'b48918c2-4e68-5b21-b7ee-278458cad7d3',
    name: 'gapFinder.ingestionQuarantine.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'e029e4e1-3afa-5163-b60d-d90b64995207',
    name: 'gapFinder.ingestionQuarantine.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'b70d36bd-fbe9-5863-8dd1-de1d3b488daf',
    name: 'gapFinder.ingestionQuarantine.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '54960b81-6ec5-56c5-af3b-1c7f01501f24',
    name: 'gapFinder.ingestionQuarantine.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.ingestionQuarantine */

  /* #region gapFinder.engine — MANUALLY MAINTAINED, re-apply after regen (hand-written flow, add-gap-finder-engine) */
  {
    id: 'b1b1a208-ab23-4ab6-bcef-e86b2ea486f6',
    name: 'gapFinder.engine.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '820561fe-6632-43af-93fa-33fef84342a4',
    name: 'gapFinder.engine.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.engine */

  /* #region gapFinder.fxRate */
  {
    id: '5cbb2369-d777-528b-8507-b828dc0f5d83',
    name: 'gapFinder.fxRate.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '29b156f9-ad68-5762-a527-58ffea5e1c53',
    name: 'gapFinder.fxRate.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '280b2f9e-7445-5b68-8d21-b19316bbbe93',
    name: 'gapFinder.fxRate.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'bce0c7b6-f728-56a3-8912-eb1c683be409',
    name: 'gapFinder.fxRate.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '75fcc5ad-8472-5812-9a7d-1bc6312d3a4a',
    name: 'gapFinder.fxRate.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'af7a36e8-c318-5c82-af47-5404447abe8e',
    name: 'gapFinder.fxRate.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.fxRate */

  /* #region gapFinder.historicalPrice */
  {
    id: '74ccc3e0-0d5a-5116-a1fc-89eecc8c6a45',
    name: 'gapFinder.historicalPrice.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'f41b05e5-9705-5f82-bad0-ddf7134dd059',
    name: 'gapFinder.historicalPrice.get',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '6c2141c9-9f09-51c3-b2d0-297363db6df8',
    name: 'gapFinder.historicalPrice.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'db7ff1a0-50ce-588c-b287-98ee4725cd4e',
    name: 'gapFinder.historicalPrice.update',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'a2df913d-2e53-5e01-b2d4-9412b97c0202',
    name: 'gapFinder.historicalPrice.upsert',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '080c1a77-354e-585e-946a-ae016837c643',
    name: 'gapFinder.historicalPrice.delete',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.historicalPrice */

  /* #region gapFinder.pipeline — MANUALLY MAINTAINED, re-apply after regen (hand-written flow, add-gap-finder-study-pipeline) */
  {
    id: 'e0b35137-cc32-4acf-93b4-1e3e3826add7',
    name: 'gapFinder.pipeline.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: 'd25e6801-2415-4a8a-8016-8228c2ae87af',
    name: 'gapFinder.pipeline.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.pipeline */

  /* #region gapFinder.judgment — MANUALLY MAINTAINED, re-apply after regen (hand-written flow, add-gap-finder-decisions-watchlist) */
  {
    id: '2a6f9c3e-6b1a-4a3f-9a2e-1f0d6b8c7e21',
    name: 'gapFinder.judgment.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '7c1d4e5a-9f3b-4c6d-8e2a-5b6f7c8d9e01',
    name: 'gapFinder.judgment.create',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.judgment */

  /* #region gapFinder.health — MANUALLY MAINTAINED, re-apply after regen (hand-written flow, add-gap-finder-system-health) */
  {
    id: '7a5343cd-5028-46f7-82ce-9ea331cc8a87',
    name: 'gapFinder.health.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  {
    id: '058dbc17-0818-4e5b-a0fc-f19a0dd7ac3e',
    name: 'gapFinder.health.run',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.health */

  /* #region gapFinder.aiCosts — MANUALLY MAINTAINED, re-apply after regen (hand-written flow, add-gap-finder-ai-costs-view). Read-only view permission (design D8); the selector's WRITE reuses the already-generated gapFinder.aiTaskConfig.update — no new write permission here. */
  {
    id: '5a5e2914-3121-4cc3-80d7-173ee13a1f6e',
    name: 'gapFinder.aiCosts.access',
    boundedContextId: '9095f910-64d1-5ca5-948a-b164f7434aee',
    roleIds: [],
  },
  /* #endregion gapFinder.aiCosts */
];

const surveillanceStampKeys = buildCronStampKeys(GAP_FINDER_CRON_STAMP_JOB.SURVEILLANCE);
const shadowReviewStampKeys = buildCronStampKeys(GAP_FINDER_CRON_STAMP_JOB.SHADOW_REVIEW);
const sourceHealthcheckStampKeys = buildCronStampKeys(GAP_FINDER_CRON_STAMP_JOB.SOURCE_HEALTHCHECK);
const studyRunJanitorStampKeys = buildCronStampKeys(GAP_FINDER_CRON_STAMP_JOB.STUDY_RUN_JANITOR);

/**
 * MANUALLY MAINTAINED — cron run stamps (design D4, add-gap-finder-system-health). Seeded with
 * `value: null` at boot (via `TOOLS_KEY_VALUE_SEEDER`, `conflictUpdateFields` EXCLUDING `value` —
 * a reboot must never clobber a stamp a cron already wrote) so the system-health view never shows
 * an empty/misleading cell before the first run. Keys come from the SAME `buildCronStampKeys`
 * helper the schedulers use — single source of truth, no literal duplication/drift.
 */
export const keyValues = [
  {
    id: '7fd66acc-4d10-4c78-9fc0-7ca2936ff2f7',
    key: surveillanceStampKeys.lastRunAtKey,
    type: ToolsKeyValueTypeEnum.TIMESTAMP,
    value: null,
    isCached: false,
    isActive: true,
    description: 'Last execution timestamp of the gap-finder "surveillance" cron.',
  },
  {
    id: '5d0faa47-6d2d-411d-ad6b-cb9211d2986a',
    key: surveillanceStampKeys.lastResultKey,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: false,
    isActive: true,
    description: 'Last result summary of the gap-finder "surveillance" cron.',
  },
  {
    id: '6763d5f5-ed81-46b9-9493-0f134fea3697',
    key: shadowReviewStampKeys.lastRunAtKey,
    type: ToolsKeyValueTypeEnum.TIMESTAMP,
    value: null,
    isCached: false,
    isActive: true,
    description: 'Last execution timestamp of the gap-finder "shadowReview" cron.',
  },
  {
    id: '4aeea157-296e-45a2-b70c-27003c93ff25',
    key: shadowReviewStampKeys.lastResultKey,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: false,
    isActive: true,
    description: 'Last result summary of the gap-finder "shadowReview" cron.',
  },
  {
    id: '5fe87e85-96e6-4e1b-bfa1-f085b62d3421',
    key: sourceHealthcheckStampKeys.lastRunAtKey,
    type: ToolsKeyValueTypeEnum.TIMESTAMP,
    value: null,
    isCached: false,
    isActive: true,
    description: 'Last execution timestamp of the gap-finder "sourceHealthcheck" cron.',
  },
  {
    id: '3bc2bb42-ec89-4af3-9778-558a16e6250e',
    key: sourceHealthcheckStampKeys.lastResultKey,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: false,
    isActive: true,
    description: 'Last result summary of the gap-finder "sourceHealthcheck" cron.',
  },
  {
    id: '06aac848-b9f9-4e55-abda-c6136a3a3698',
    key: studyRunJanitorStampKeys.lastRunAtKey,
    type: ToolsKeyValueTypeEnum.TIMESTAMP,
    value: null,
    isCached: false,
    isActive: true,
    description: 'Last execution timestamp of the gap-finder "studyRunJanitor" cron.',
  },
  {
    id: '1302b215-ed8a-48ee-b54e-df985a15dc2b',
    key: studyRunJanitorStampKeys.lastResultKey,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: false,
    isActive: true,
    description: 'Last result summary of the gap-finder "studyRunJanitor" cron.',
  },
  /**
   * MANUALLY MAINTAINED — AI monthly budget cap (design D5, add-gap-finder-ai-layer). Seeded with
   * `value: null` so the budget middleware falls back to `AI_MONTHLY_BUDGET_USD` (env) until an
   * operator sets this key from the admin UI; the seeder NEVER overwrites `value` on reboot.
   */
  {
    id: '8d3a768b-1a40-4a34-9c31-98f039b598ea',
    key: 'gapFinder.ai.monthlyBudgetUsd',
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: null,
    isCached: false,
    isActive: true,
    description:
      'Monthly USD budget cap for gap-finder AI calls (peer-curation and future tasks). ' +
      'Editable without redeploy; null falls back to the AI_MONTHLY_BUDGET_USD env var, and ' +
      'if neither is set the budget check fails open (logs a warning, does not block).',
  },
];
