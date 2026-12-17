// Public YouTube watch links checked on 2026-12-17. No synthetic video or live stats.
// Images are delivered directly by YouTube's thumbnail CDN.
export const realVideos = [
  ["iogcY_4xGjo", "$1 vs $1,000,000 Hotel Room!", "MrBeast", "2022-10-22"],
  ["ESABTN4VtrA", "iPhone Duo Review: First Generation Fun!", "Marques Brownlee", "2026-10-21"],
  ["6mRbDEtDoyA", "The Untold Truth About Money: How to Build Wealth From Nothing.", "James Jani", "2020-04-16"],
  ["hFZFjoX2cGg", "Backyard Squirrel Maze 1.0- Ninja Warrior Course", "Mark Rober"],
  ["eyZEqSPeMwg", "Relativity is really weird. Let me explain...", "Veritasium", "2026-10-23"],
  ["6o2tm00Ar8A", "How I Manage My Time - The Trident Calendar System", "Ali Abdaal", "2023-04-24"],
  ["8nHBGFKLHZQ", "What if there was a black hole in your pocket?", "Kurzgesagt - In a Nutshell"],
  ["7IKab3HcfFk", "I Survived 50 Hours In Antarctica", "MrBeast", "2022-12-24"],
  ["PHe0bXAIuk0", "How The Economic Machine Works by Ray Dalio", "Principles by Ray Dalio", "2013-09-22"],
  ["c347oYQO57A", "So This is Peak Smartphone", "Marques Brownlee"],
  ["nR80VkXyjYE", "The Only Time Management Video You'll Ever Need", "Ali Abdaal", "2026-12-14"],
  ["7Pq-S557XQU", "What Happened to Horses Is Happening to Us", "CGP Grey"],
].map(([id, title, channel, date]) => ({
  id, title, channel, date, views: null,
  image: "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg"
}));
