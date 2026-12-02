const router = require('express').Router();
const Post = require('../models/post');
const Customer = require('../models/customer');
const { auth, verified, admin } = require('../middleware/community');

const PAGE_SIZE = 12;
const REPORTS_TO_HIDE = 3; // this many different reports hide a post automatically

// Wrap async handlers so one error never crashes the server
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch((e) => {
    if (e.name === 'ValidationError' || e.name === 'CastError') {
      return res.status(400).json({ message: e.message });
    }
    console.error(e);
    res.status(500).json({ message: 'Server error. Please try again.' });
  });

const AUTHOR_FIELDS = 'name isVerified';
const score = (p) => p.likeCount + p.commentCount * 2;

/* ---------- READ ---------- */

// Feed. /posts?category=routes&page=1
router.get('/posts', wrap(async (req, res) => {
  const filter = { hidden: false };
  if (req.query.category) filter.category = req.query.category;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const posts = await Post.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .populate('author', AUTHOR_FIELDS)
    .select('-comments -reports');
  res.json(posts);
}));

// Popular / highly engaged posts
router.get('/posts/trending', wrap(async (req, res) => {
  const posts = await Post.find({ hidden: false, score: { $gt: 0 } })
    .sort({ score: -1, createdAt: -1 })
    .limit(3)
    .populate('author', AUTHOR_FIELDS)
    .select('-comments -reports');
  res.json(posts);
}));

// Moderators: reported or hidden posts
router.get('/posts/admin/reported', auth, admin, wrap(async (req, res) => {
  const posts = await Post.find({ $or: [{ 'reports.0': { $exists: true } }, { hidden: true }] })
    .sort({ updatedAt: -1 })
    .populate('author', AUTHOR_FIELDS)
    .select('-comments');
  res.json(posts);
}));

// Everything one user has done (profile activity)
router.get('/user/:id', wrap(async (req, res) => {
  const user = await Customer.findById(req.params.id).select('name isVerified');
  if (!user) return res.status(404).json({ message: 'User not found' });

  const posts = await Post.find({ author: user._id, hidden: false })
    .sort({ createdAt: -1 })
    .populate('author', AUTHOR_FIELDS)
    .select('-comments -reports');

  const commented = await Post.find({ 'comments.author': user._id, hidden: false })
    .select('title comments');
  const comments = commented
    .flatMap((p) => p.comments
      .filter((c) => String(c.author) === String(user._id))
      .map((c) => ({ postId: p._id, postTitle: p.title, text: c.text, createdAt: c.createdAt })))
    .sort((a, b) => b.createdAt - a.createdAt);

  res.json({
    user: { _id: user._id, name: user.name, isVerified: user.isVerified, joined: user._id.getTimestamp() },
    posts,
    comments,
  });
}));

// One post with its comments
router.get('/posts/:id', wrap(async (req, res) => {
  const post = await Post.findById(req.params.id)
    .populate('author', AUTHOR_FIELDS)
    .populate('comments.author', AUTHOR_FIELDS)
    .select('-reports');
  if (!post || post.hidden) return res.status(404).json({ message: 'This post was not found or has been removed.' });
  res.json(post);
}));

/* ---------- WRITE ---------- */

// Create a post (verified users only)
router.post('/posts', auth, verified, wrap(async (req, res) => {
  const { title, body, imageUrl, category } = req.body;
  const post = await Post.create({
    title, body, imageUrl: imageUrl || undefined,
    category: category || 'general',
    author: req.user._id,
  });
  res.status(201).json(post);
}));

// Like / unlike (any signed-in user)
router.post('/posts/:id/like', auth, wrap(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.hidden) return res.status(404).json({ message: 'Post not found' });
  const index = post.likedBy.findIndex((u) => String(u) === String(req.user._id));
  if (index >= 0) post.likedBy.splice(index, 1);
  else post.likedBy.push(req.user._id);
  post.likeCount = post.likedBy.length;
  post.score = score(post);
  await post.save();
  res.json({ likeCount: post.likeCount, liked: index < 0 });
}));

// Comment (verified users only)
router.post('/posts/:id/comments', auth, verified, wrap(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.hidden) return res.status(404).json({ message: 'Post not found' });
  post.comments.push({ author: req.user._id, text: req.body.text });
  post.commentCount = post.comments.length;
  post.score = score(post);
  await post.save();
  res.status(201).json({ ok: true });
}));

// Report a post
router.post('/posts/:id/report', auth, wrap(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (String(post.author) === String(req.user._id))
    return res.status(400).json({ message: "You can't report your own post." });
  if (post.reports.some((r) => String(r.user) === String(req.user._id)))
    return res.status(400).json({ message: 'You already reported this post.' });
  post.reports.push({ user: req.user._id, reason: String(req.body.reason || 'Other').slice(0, 100) });
  if (post.reports.length >= REPORTS_TO_HIDE) post.hidden = true;
  await post.save();
  res.json({ ok: true });
}));

// Delete (the author or a moderator)
router.delete('/posts/:id', auth, wrap(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Not found' });
  if (String(post.author) !== String(req.user._id) && req.user.role !== 'admin')
    return res.status(403).json({ message: "You can't delete this post." });
  await post.deleteOne();
  res.json({ ok: true });
}));

// Moderators: bring a post back (clears the reports) or hide it
router.patch('/posts/:id/restore', auth, admin, wrap(async (req, res) => {
  const post = await Post.findByIdAndUpdate(req.params.id, { hidden: false, reports: [] }, { new: true });
  res.json(post);
}));
router.patch('/posts/:id/hide', auth, admin, wrap(async (req, res) => {
  const post = await Post.findByIdAndUpdate(req.params.id, { hidden: true }, { new: true });
  res.json(post);
}));

module.exports = router;
