export function present(coach) {
  return {release:'v1',presentation:'plain',text:coach.text ?? 'The scripted provider is unavailable. Read the pinned guide or ask a trainer.',citation:coach.citation ?? null};
}
