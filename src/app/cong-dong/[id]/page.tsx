/* eslint-disable @next/next/no-img-element -- ảnh cộng đồng đã nén sẵn khi tải lên, phát qua /media */
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/site/Brand";
import { exifLine, feedImageUrl } from "@/lib/community";
import { getFeedPost, type FeedPostData } from "@/lib/community-public";
import { getCommunityViewer, getFeedComments, getLikedIds } from "@/lib/community-viewer";
import { FeedComments, PostActions } from "../FeedClient";
import { authorOf, PostHeader } from "../PostCard";
import "../../luxe.css";
import "../community.css";

// Mỗi bài một id, không prerender; nội dung đã cache trong getFeedPost
export const instant = false;

function titleOf(post: FeedPostData) {
  return post.title ?? (post.kind === "WORK" ? `Tác phẩm của ${authorOf(post).name}` : "Bài bàn luận");
}

export async function generateMetadata({ params }: PageProps<"/cong-dong/[id]">): Promise<Metadata> {
  const { id } = await params;
  const post = /^[a-z0-9]{10,40}$/.test(id) ? await getFeedPost(id) : null;
  if (!post) return { robots: { index: false } };
  const title = titleOf(post);
  const description = post.body.slice(0, 180) || `${title} · ${authorOf(post).name}`;
  return {
    title,
    description,
    openGraph: { title, description, type: "article", ...(post.images[0] && { images: [feedImageUrl(post.images[0].key)] }) },
  };
}

async function Actions({ post }: { post: FeedPostData }) {
  const [viewer, liked] = await Promise.all([getCommunityViewer(), getLikedIds([post.id])]);
  const owner = !!viewer && viewer.id === post.authorId;
  return (
    <PostActions
      detail
      postId={post.id}
      title={titleOf(post)}
      initialLiked={liked.has(post.id)}
      initialCount={post.likeCount}
      commentCount={post.commentCount}
      loggedIn={!!viewer}
      canDelete={owner || !!viewer?.isAdmin}
      canEdit={owner}
      canReport={!!viewer && !owner}
    />
  );
}

async function Comments({ post }: { post: FeedPostData }) {
  const v = await getFeedComments(post);
  return <FeedComments postId={post.id} initial={v.comments} loggedIn={v.loggedIn} moderator={v.moderator} heading={post.kind === "WORK" ? "Góp ý & bình luận" : "Thảo luận"} />;
}

export default async function FeedPostPage({ params }: PageProps<"/cong-dong/[id]">) {
  const { id } = await params;
  const post = /^[a-z0-9]{10,40}$/.test(id) ? await getFeedPost(id) : null;
  if (!post) notFound();
  const isWork = post.kind === "WORK";
  const back = isWork ? "/cong-dong" : "/cong-dong?tab=ban-luan";

  return (
    <div className="lx-theme relative isolate flex min-h-screen flex-col">
      <SiteHeader active="cong-dong" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-3 pb-20 pt-6 sm:px-5">
        <Link href={back} className="text-sm font-semibold text-[#a79c8b] hover:text-[#f1dcaa]">
          ← {isWork ? "Bảng tin tác phẩm" : "Bàn luận"}
        </Link>

        <article className="cd-card mt-4 overflow-hidden">
          <div className="px-4 pt-5 sm:px-6">
            <PostHeader post={post} />
            {post.title && <h1 className={`mt-4 font-semibold leading-snug text-[#efe6d6] ${isWork ? "text-xl" : "text-2xl"}`}>{post.title}</h1>}
            {post.body && <p className="mt-3 whitespace-pre-line break-words text-[15px] leading-relaxed text-[#d5c9b5]">{post.body}</p>}
          </div>

          {post.images.length > 0 && (
            <div className={`mt-5 space-y-3 ${isWork ? "" : "px-4 sm:px-6"}`}>
              {post.images.map((img, i) => {
                const exif = exifLine(img.exif);
                return (
                  <figure key={img.id}>
                    <a href={feedImageUrl(img.key)} target="_blank" rel="noopener" className={`block bg-black/40 ${isWork ? "" : "overflow-hidden rounded-2xl"}`}>
                      <img
                        src={feedImageUrl(img.key)}
                        alt={i === 0 ? titleOf(post) : ""}
                        width={img.width}
                        height={img.height}
                        loading={i === 0 ? "eager" : "lazy"}
                        className="mx-auto max-h-[85vh] w-auto max-w-full object-contain"
                      />
                    </a>
                    {exif && <figcaption className="px-4 pt-1.5 font-mono text-[11px] tracking-wide text-[#a79c8b] sm:px-6">{exif}</figcaption>}
                  </figure>
                );
              })}
            </div>
          )}

          <div className="mt-4 border-t border-[#c9a96e]/10 px-2 py-1.5 sm:px-4">
            <Suspense fallback={<div className="h-10" />}>
              <Actions post={post} />
            </Suspense>
          </div>
        </article>

        <div className="cd-card mt-5 p-4 sm:p-6">
          <Suspense fallback={<p className="text-sm text-[#a79c8b]">Đang tải bình luận…</p>}>
            <Comments post={post} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
