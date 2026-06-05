import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer';

export async function POST(req: NextRequest) {
  try {
    const { html, filename } = await req.json();

    if (!html) {
      return NextResponse.json({ error: 'HTML content is required' }, { status: 400 });
    }

    // Launch puppeteer with common flags for server environments
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const page = await browser.newPage();
    
    // Set a viewport that matches our standard itinerary width
    await page.setViewport({ width: 1200, height: 1200, deviceScaleFactor: 2 }); // High-DPI capture

    // Set the HTML content
    await page.setContent(html, { 
      waitUntil: 'networkidle0',
      timeout: 60000 
    });

    // Calculate dynamic height based on the content
    const height = await page.evaluate(() => {
      document.body.style.overflow = 'visible';
      document.documentElement.style.overflow = 'visible';
      
      const root = document.querySelector('.itin-detail-root') as HTMLElement;
      if (root) {
        return Math.ceil(root.getBoundingClientRect().height);
      }

      return Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    });

    // Capture the screenshot of the whole page
    const imageBuffer = await page.screenshot({
      fullPage: true,
      type: 'png',
      omitBackground: false,
    });

    await browser.close();

    // Stream the buffer back as PNG
    return new NextResponse(Buffer.from(imageBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="${filename || 'itinerary'}.png"`,
        'Cache-Control': 'no-cache',
      },
    });

  } catch (error: any) {
    console.error('Image Export Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate image', details: error.message }, 
      { status: 500 }
    );
  }
}
