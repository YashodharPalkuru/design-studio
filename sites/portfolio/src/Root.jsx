import { SiteCtx } from './Shell.jsx';
import App from './App.jsx';
import { BlogIndex, Post } from './Blog.jsx';
import NotFound from './NotFound.jsx';

export default function Root({ page = 'home', root = './', clean = false, feed = false, data = {} }) {
  const view = page === 'post' ? <Post post={data.post} /> : page === 'blog' ? <BlogIndex posts={data.posts || []} />
    : page === 'notfound' ? <NotFound /> : <App posts={data.posts || []} />;
  return <SiteCtx.Provider value={{ page, root, clean, feed }}>{view}</SiteCtx.Provider>;
}
