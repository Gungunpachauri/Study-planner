/** Words that tell which icon suits a new subject or category. Keys are from components/icons.tsx. */
const ICONS: [RegExp, string][] = [
  [/\b(gym|workout|exercise|fitness|yoga|run(ning)?|walk|sports?)\b/i, 'dumbbell'],
  [/\b(health|self.?care|doctor|medicine|sleep|meditat\w*)\b/i, 'heart'],
  [/\b(home|house|chores?|clean(ing)?|laundry)\b/i, 'home'],
  [/\b(food|cook(ing)?|meals?|diet|kitchen)\b/i, 'food'],
  [/\b(shop(ping)?|buy|grocer\w*|errands?)\b/i, 'bag'],
  [/\b(work|jobs?|office|internship|interviews?|placements?|career)\b/i, 'work'],
  [/\b(family|friends?|social|people)\b/i, 'people'],
  [/\b(music|guitar|piano|sing(ing)?|dance)\b/i, 'music'],
  [/\b(art|draw(ing)?|paint(ing)?|design)\b/i, 'palette'],
  [/\b(english|hindi|language|french|german|spanish)\b/i, 'lang'],
  [/\b(maths?|calculus|algebra|statistics)\b/i, 'calc'],
  [/\b(physics|chemistry|biology|science)\b/i, 'flask'],
  [/\b(backend|servers?|database|dbms|sql)\b/i, 'server'],
  [/\b(code|coding|programming|python|java|javascript|web)\b/i, 'code'],
  [/\b(personal|general|other|misc)\b/i, 'star'],
];

/** A fitting icon for a name, if one is known. */
export const iconFor = (name: string) => ICONS.find(([re]) => re.test(name))?.[1];
