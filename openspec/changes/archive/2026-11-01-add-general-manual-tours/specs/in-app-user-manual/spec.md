## MODIFIED Requirements

### Requirement: Process examples are recorded by a script from declared steps

Every video example SHALL come from a recording script that runs declared steps against the
application; no video SHALL be recorded by hand. A chapter SHALL declare a video with the marker
`<!-- video: <slug> -->`, and its steps SHALL live in the `videos/<slug>.yaml` file beside the chapter,
in the language of the chapter: `blueprint/<bc>/manual/<lang>/videos/` for a bounded-context chapter,
`docs/manual/<lang>/videos/` for a general chapter. The steps SHALL find each control by its role and
its visible label, the same words the chapter uses. Each recording SHALL start from an empty database
with only its declared setup steps applied, outside the video, so that a video shows demonstration
data only. The compile script SHALL replace each marker with the video of its slug, and SHALL fail
when a marker has no video or a steps file has no marker.

#### Scenario: A declared video is recorded

- **WHEN** the recording script runs for a bounded context whose chapter declares a video with its
  steps file
- **THEN** it writes `blueprint/<bc>/manual/media/<slug>.mp4` from those steps, starting at the declared
  route with the session already open

#### Scenario: A video of a general chapter is recorded

- **WHEN** the recording script runs for the general chapters and a general chapter declares a video
  with its steps file
- **THEN** it writes `docs/manual/media/<slug>.mp4` from those steps
- **AND** the compiled general chapter shows that video in place of its marker

#### Scenario: A renamed label breaks the recording

- **WHEN** a screen changes the label of a control that the steps of a video name
- **THEN** the recording script fails and names the video and the step

#### Scenario: Each video starts from the same state

- **WHEN** two videos of one bounded context are recorded in one run
- **THEN** each video shows only the data of its own setup steps, never the data that another video
  created

#### Scenario: A marker without its video fails the compile

- **WHEN** a chapter declares `<!-- video: <slug> -->` and its MP4 file does not exist
- **THEN** the compile script fails and names the chapter and the slug

#### Scenario: A release checks every video and keeps only the needed changes

- **WHEN** `/manual:release` runs
- **THEN** the steps of every video run as a check
- **AND** only the videos of a bounded context with changes in the release, or with a changed steps
  file, get a new MP4
