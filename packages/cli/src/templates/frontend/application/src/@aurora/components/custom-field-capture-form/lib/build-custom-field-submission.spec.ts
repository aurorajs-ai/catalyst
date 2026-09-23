import { buildCustomFieldCaptureModel } from './build-custom-field-capture-model';
import { buildCustomFieldSubmission } from './build-custom-field-submission';
import { CUSTOM_FIELD_SUBMISSION_CASES } from './build-custom-field-submission.fixtures';

describe('buildCustomFieldSubmission', () => {
  for (const testCase of CUSTOM_FIELD_SUBMISSION_CASES) {
    it(`matches the pre-migration submissionValues() for: ${testCase.name}`, () => {
      const seed = buildCustomFieldCaptureModel(testCase.definitions, testCase.rows);
      const value = { ...seed, ...testCase.overrides };

      expect(buildCustomFieldSubmission(testCase.definitions, value, seed)).toEqual(
        testCase.expected,
      );
    });
  }
});
