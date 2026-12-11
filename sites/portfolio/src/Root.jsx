import { SiteCtx } from './Shell.jsx';
import App from './App.jsx';
import { BlogIndex, Post } from './Blog.jsx';

export default function Root({ page = 'home', root = './', clean = false, data = {} }) {
  const view = page === 'post' ? <Post post={data.post} /> : page === 'blog' ? <BlogIndex posts={data.posts || []} /> : <App posts={data.posts || []} />;
  return <SiteCtx.Provider value={{ page, root, clean }}>{view}</SiteCtx.Provider>;
}
