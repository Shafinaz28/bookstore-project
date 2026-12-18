// Blog posts, newest first. To add one, copy a post, give it a new slug, and put its picture at
// client/public/images/blog/<slug>.jpg (until that file exists, a coloured panel is shown instead).
export const POSTS = [
  {
    slug: "build-a-daily-reading-habit",
    title: "How to Build a Daily Reading Habit",
    author: "BookStore Team",
    date: "2026-12-10",
    excerpt: "Small, steady steps beat big resolutions. Here are simple ways to make reading part of every day.",
    body: [
      "Most of us want to read more, but busy days get in the way. The good news is that a reading habit doesn't need hours. It needs a small, regular slot that you protect.",
      "Start with ten pages. Pick a time you already have, such as with your morning tea, on the commute or before bed, and read ten pages then. Ten pages a day is more than a dozen books a year.",
      "Keep a book within reach. Leave one on your bedside table, one in your bag and one on your phone. When a spare five minutes appears, you're ready.",
      "Read what you enjoy. A habit grows from pleasure, not duty. If a book isn't working for you after fifty pages, it's fine to put it down and choose another.",
      "Finally, track your progress. Ticking off each finished book on a list is a small reward that keeps you going.",
    ],
  },
  {
    slug: "indian-writers-to-read",
    title: "Indian Writers Every Reader Should Know",
    author: "BookStore Team",
    date: "2026-11-24",
    excerpt: "From Booker Prize winners to a President's memoir, these books bring India's stories to life.",
    body: [
      "Indian writing in English has given the world some of its most memorable books. Here are a few to start with, all available in our store.",
      "The God of Small Things by Arundhati Roy won the Booker Prize in 1997. Set in Kerala, it follows twins Estha and Rahel and the events of one summer that shape their lives.",
      "The White Tiger by Aravind Adiga won the Booker Prize in 2008. Told by Balram, a driver from a poor village, it is a sharp look at ambition and class.",
      "India After Gandhi by Ramachandra Guha tells the story of the country from independence onwards, and reads as easily as a novel.",
      "Wings of Fire, by A. P. J. Abdul Kalam with Arun Tiwari, is the life story of the scientist who became India's President, and a favourite with readers young and old.",
    ],
  },
  {
    slug: "choosing-books-for-young-readers",
    title: "Choosing the Right Books for Young Readers",
    author: "BookStore Team",
    date: "2026-11-08",
    excerpt: "Tips for parents and gift-givers on finding books children will love and want to finish.",
    body: [
      "The right book at the right time can turn a child into a lifelong reader. Here are a few tips for choosing well.",
      "Follow their interests. A child who loves animals may fall for Charlotte's Web; one who loves a bit of mischief may adore Matilda.",
      "Read aloud together, even after they can read alone. Sharing a story builds vocabulary and makes reading a happy time.",
      "Let them choose. Taking a child to browse and pick their own book gives them ownership, and they're more likely to finish it.",
      "For teenagers, series such as The Hunger Games keep the pages turning and lead naturally from one book to the next.",
    ],
  },
  {
    slug: "start-a-book-club",
    title: "How to Start a Book Club With Friends",
    author: "BookStore Team",
    date: "2026-10-22",
    excerpt: "Good company and a good book: a simple guide to starting a book club that lasts.",
    body: [
      "A book club turns reading into something you share. It's easier to start one than you might think.",
      "Keep it small to begin with. Four to eight people is enough for a lively talk where everyone gets a say.",
      "Agree on a rhythm. Meeting once a month gives everyone time to finish the book without feeling rushed.",
      "Take turns choosing. When each member picks a book in turn, you'll read things you would never have chosen yourself.",
      "Bring a few questions. What did you think of the ending? Which character would you like to meet? Simple questions get the conversation going.",
    ],
  },
  {
    slug: "classics-worth-reading",
    title: "Classics Worth Reading at Any Age",
    author: "BookStore Team",
    date: "2026-10-06",
    excerpt: "Some books never grow old. Here are a few classics that are as rewarding today as when they were written.",
    body: [
      "A classic is a book that keeps finding new readers. These are a good place to start, and all are in our store.",
      "Pride and Prejudice by Jane Austen (1813) is a sharp, funny story of first impressions and second thoughts.",
      "Jane Eyre by Charlotte Brontë (1847) follows an orphan girl who grows into a woman determined to live on her own terms.",
      "The Old Man and the Sea by Ernest Hemingway (1952) is a short, powerful tale of an old fisherman's struggle with a great fish.",
      "The Hobbit by J.R.R. Tolkien (1937) is the adventure that started a world, and a perfect first step into fantasy.",
    ],
  },
  {
    slug: "caring-for-your-books",
    title: "Simple Ways to Care for Your Books",
    author: "BookStore Team",
    date: "2026-09-18",
    excerpt: "Keep your favourite books looking good for years with a few easy habits.",
    body: [
      "A well-loved book shows its age, but a little care keeps it readable for a long time.",
      "Keep books out of direct sunlight, which fades covers and dries out pages.",
      "Store them upright, with books of a similar height side by side, so the covers don't bend.",
      "Use a bookmark rather than folding page corners or leaving a book open face down, which strains the spine.",
      "Keep shelves away from damp walls and kitchens, and dust them now and then. Your books will thank you.",
    ],
  },
];

export const findPost = (slug) => POSTS.find((p) => p.slug === slug);
export const postDate = (iso) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
