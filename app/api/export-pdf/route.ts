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
    
    // Set a massive initial viewport to force layout rendering for all items
    // This resolves issues where bottom content is un-rendered or clipped
    await page.setViewport({ width: 1200, height: 5000 });

    // Set the HTML content directly
    await page.setContent(html, { 
      waitUntil: 'networkidle0',
      timeout: 60000 // Increase timeout to 60s for multi-day itineraries with many images
    });

    // Calculate height dynamically based on the fully rendered content
    const height = await page.evaluate(() => {
      // Force all elements to be visible for height calculation
      document.body.style.overflow = 'visible';
      document.documentElement.style.overflow = 'visible';
      
      const root = document.querySelector('.itin-detail-root') as HTMLElement;
      if (root) {
        return Math.ceil(root.getBoundingClientRect().height) + 100;
      }

      return Math.max(
        document.body.scrollHeight, 
        document.body.offsetHeight, 
        document.documentElement.clientHeight, 
        document.documentElement.scrollHeight, 
        document.documentElement.offsetHeight
      ) + 100; // Fallback
    });

    // Generate the PDF as a single long page
    // Removed pageRanges: '1' to allow full content capture across multiple "logical" pages
    const pdfBuffer = await page.pdf({
      width: '1200px',
      height: `${height}px`,
      printBackground: true,
    });

    await browser.close();

    // Stream the buffer back as PDF
    return new NextResponse(Buffer.from(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename || 'itinerary'}.pdf"`,
        'Cache-Control': 'no-cache',
      },
    });

  } catch (error: any) {
    console.error('PDF Generation Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate PDF', details: error.message }, 
      { status: 500 }
    );
  }
}
