// Offline workflows work on the static demo and never send a post or start generation.
export function planRequest(text, profile, page) {
  const channels = ['TikTok','YouTube','Instagram','Facebook'].filter(n => text.toLowerCase().includes(n.toLowerCase()));
  const subject = page?.title || profile.name;
  if (/\b(create|make|generate|produce|price|cost|quote|request|want)\b/i.test(text) && /\b(video|film|animation|reel)s?\b/i.test(text)) {
    return {
      title:'Video production brief',
      draft:[text, 'Opening shot: introduce '+subject+' on court.', 'Middle: show the players and the moment behind the story.', 'Close: invite viewers to visit '+(page?.url || profile.website), 'Confirm audience, duration, aspect ratio, footage rights and deadline before production.'].join('\n'),
      status:'Planning here uses no generation credits. Rendering needs a video provider. Omar can quote the model, clip length, revisions and editing before you approve a cost.'
    };
  }
  if (/\b(post|caption|publish|upload|schedule)\b/i.test(text) && (channels.length || /social|caption|post/i.test(text))) {
    return {
      title:(channels.join(' + ') || 'Social')+' post',
      draft:'From the courts to the community. Explore '+subject+' with '+profile.name+'. '+(page?.url || profile.website)+'\n\nCreative direction: '+text,
      status:'Edit this caption below. Posting from this portal needs publishing permission from your social account. You can copy the caption and publish in your own account now.'
    };
  }
  if (/\b(ask omar|request|estimate|escalate|quote)\b/i.test(text)) {
    return {title:'Request for Omar',draft:text,status:'Describe the outcome, timing and budget. Omar can confirm feasibility and any price before work starts.'};
  }
  return null;
}
