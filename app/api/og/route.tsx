import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = searchParams.get('title') || 'MIRAI Lab';
  const kicker = searchParams.get('kicker') || 'FIRST LIGHT / 夜明け';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background:
            'radial-gradient(ellipse 90% 45% at 50% 100%, rgba(38,154,217,0.28) 0%, rgba(13,42,107,0.45) 45%, #030916 85%)',
          backgroundColor: '#030916',
          color: '#F5F8FD',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            fontSize: '20px',
            letterSpacing: '0.16em',
            color: '#7FA6FF',
          }}
        >
          <span>MIRAI LAB</span>
          <span style={{ color: 'rgba(255,255,255,0.25)' }}>·</span>
          <span>{kicker}</span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          <div
            style={{
              fontSize: '58px',
              fontWeight: 600,
              lineHeight: 1.18,
              color: '#F5F8FD',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#8FA3C4',
            }}
          >
            今のシステムを、未来へ。｜ Engineering · Security · AI & Web
          </div>
        </div>

        {/* Horizon line with single point of first light */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            height: '2px',
            backgroundColor: 'rgba(255,255,255,0.18)',
            position: 'relative',
          }}
        >
          <div
            style={{
              width: '14px',
              height: '14px',
              borderRadius: '999px',
              backgroundColor: '#269AD9',
              marginLeft: '48%',
              boxShadow: '0 0 24px #2A6BFF',
            }}
          />
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
