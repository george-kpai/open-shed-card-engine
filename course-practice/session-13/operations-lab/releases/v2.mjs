export function present(coach) {
  return {release:'v2',presentation:'structured',text:coach.text ?? 'The scripted provider is unavailable. Read the pinned guide or ask a trainer.',citation:coach.citation ?? null,notice:'Local scripted teaching response, not a language model.'};
}
