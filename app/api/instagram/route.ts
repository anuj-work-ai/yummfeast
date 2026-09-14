import { NextResponse } from 'next/server';

// Disable all caching to ensure the feed auto-refreshes on every load
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  const userId = process.env.INSTAGRAM_USER_ID;
  const limit = '12';

  if (!accessToken || !userId) {
    return NextResponse.json({ error: 'Missing Instagram configuration' }, { status: 500 });
  }

  try {
    const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
    const url = `https://graph.facebook.com/v25.0/${userId}/media?fields=${fields}&limit=${limit}&access_token=${accessToken}`;

    const response = await fetch(url, { cache: 'no-store' });
    const data = await response.json();

    if (data.error) {
      console.error('Instagram API Error:', data.error);
      return NextResponse.json({ error: 'Failed to fetch Instagram posts' }, { status: 500 });
    }

    // Filter out posts without media URLs and sort by newest
    const validData = (data.data || []).filter((post: any) => post.media_url || post.thumbnail_url);
    const sorted = validData.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Map to match the frontend expected format
    const formattedData = sorted.map((post: any) => ({
      id: post.id,
      img: post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url,
      link: post.permalink,
      type: post.media_type === 'VIDEO' ? 'video' : (post.media_type === 'CAROUSEL_ALBUM' ? 'carousel' : 'image'),
      dateAdded: post.timestamp
    }));

    return NextResponse.json({ data: formattedData });
  } catch (error) {
    console.error('Error fetching instagram:', error);
    return NextResponse.json({ error: 'Failed to fetch Instagram posts' }, { status: 500 });
  }
}
