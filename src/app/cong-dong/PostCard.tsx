/* eslint-disable @next/next/no-img-element -- ảnh cộng đồng đã nén sẵn khi tải lên, phát qua /media */
import Link from "next/link";
import { exifLine, feedImageUrl, timeAgo, topicLabel } from "@/lib/community";
import type { FeedPostData } from "@/lib/community-public";
import { ROLE_LABEL, studioProfileImageUrl } from "@/lib/studio-tags";
import { Avatar } from "./Composer";
import { Carousel, ClampText, PostActions } from "./FeedClient";

export type CardViewer = { id: string; isAdmin: boolean } | null;

const ROLE_ICON = { PHOTOGRAPHER: "📷", ARTIST: "🎨" } as const;

export function authorOf(post: FeedPostData) {
  const p = post.profile;
  return {
    name: p?.displayName || post.author.name || "Thành viên",
    avatarUrl: p ? studioProfileImageUrl(p.id, "avatar", p.avatarKey) : null,
    href: p?.isPublic ? `/studio/${p.username}` : null,
    role: post.role,
  };
}

export function PostHeader({ post }: { post: FeedPostData }) {
  const a = authorOf(post);
  const name = <span className="font-semibold text-[#efe6d6]">{a.name}</span>;
  return (
    <div className="flex items-center gap-3">
      {a.href ? (
        <Link href={a.href} className="shrink-0">
          <Avatar name={a.name} url={a.avatarUrl} />
        </Link>
      ) : (
        <Avatar name={a.name} url={a.avatarUrl} />
      )}
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm">
          {a.href ? (
            <Link href={a.href} className="hover:text-[#f1dcaa]">
              {name}
            </Link>
          ) : (
            name
          )}
          {a.role && (
            <span className="ml-2 rounded-full border border-[#c9a96e]/30 px-2 py-0.5 text-[11px] font-semibold text-[#f1dcaa]">
              {ROLE_ICON[a.role]} {ROLE_LABEL[a.role]}
            </span>
          )}
        </p>
        <p className="mt-0.5 text-xs text-[#a79c8b]">
          <Link href={`/cong-dong/${post.id}`} className="hover:underline">
            <time dateTime={post.createdAt.toISOString()} suppressHydrationWarning>
              {timeAgo(post.createdAt)}
            </time>
          </Link>
          {post.editedAt && (
            <span title={`Sửa lúc ${post.editedAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`}> · đã sửa</span>
          )}
          {post.kind === "DISCUSSION" && post.topic && (
            <>
              {" · "}
              <Link href={`/cong-dong?tab=ban-luan&chu-de=${post.topic}`} className="font-semibold text-[#d5c9b5] hover:text-[#f1dcaa]">
                {topicLabel(post.topic)}
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/** Ảnh trong bài bàn luận: lưới nhỏ (1–4 ảnh), bấm vào mở bài */
function DiscussionImages({ post }: { post: FeedPostData }) {
  const imgs = post.images;
  if (!imgs.length) return null;
  const one = imgs.length === 1;
  return (
    <Link href={`/cong-dong/${post.id}`} className={`mt-3 grid gap-1.5 overflow-hidden rounded-2xl ${one ? "" : "grid-cols-2"}`}>
      {imgs.map((img) => (
        <img
          key={img.id}
          src={feedImageUrl(img.key, "sm")}
          alt=""
          width={img.width}
          height={img.height}
          loading="lazy"
          className={`w-full bg-black/30 object-cover ${one ? "aspect-[16/9]" : "aspect-square"}`}
        />
      ))}
    </Link>
  );
}

export function PostCard({ post, liked, viewer }: { post: FeedPostData; liked: boolean; viewer: CardViewer }) {
  const isWork = post.kind === "WORK";
  const title = post.title ?? (isWork ? `Tác phẩm của ${authorOf(post).name}` : "Bài bàn luận");
  const exif = isWork ? exifLine(post.images[0]?.exif) : null;
  const owner = !!viewer && viewer.id === post.authorId;

  return (
    <article className="cd-card cd-rise overflow-hidden">
      <div className="px-4 pt-4 sm:px-5">
        <PostHeader post={post} />
        {!isWork && (
          <Link href={`/cong-dong/${post.id}`} className="mt-3 block text-lg font-semibold leading-snug text-[#efe6d6] hover:text-[#f1dcaa]">
            {post.title}
          </Link>
        )}
        {isWork && post.title && <p className="mt-3 font-semibold text-[#efe6d6]">{post.title}</p>}
        {post.body && <ClampText text={post.body} lines={isWork ? 3 : 5} className="mt-2 text-[15px] leading-relaxed text-[#d5c9b5]" />}
        {!isWork && <DiscussionImages post={post} />}
      </div>

      {isWork && post.images.length > 0 && (
        <div className="mt-3">
          <Carousel images={post.images} href={`/cong-dong/${post.id}`} alt={title} />
          {exif && <p className="px-4 pt-2 font-mono text-[11px] tracking-wide text-[#a79c8b] sm:px-5">{exif}</p>}
        </div>
      )}

      <div className="mt-2 border-t border-[#c9a96e]/10 px-2 py-1.5 sm:px-3">
        <PostActions
          postId={post.id}
          title={title}
          initialLiked={liked}
          initialCount={post.likeCount}
          commentCount={post.commentCount}
          loggedIn={!!viewer}
          canDelete={owner || !!viewer?.isAdmin}
          canEdit={owner}
          canReport={!!viewer && !owner}
        />
      </div>
    </article>
  );
}
