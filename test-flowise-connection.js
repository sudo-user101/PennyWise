// Quick test script to check Flowise API connection
const FLOWISE_SEARCH_URL = process.env.EXPO_PUBLIC_FLOWISE_SEARCH_URL;
const FLOWISE_CONVERSATION_URL = process.env.EXPO_PUBLIC_FLOWISE_CONVERSATION_URL;

async function testFlowiseConnection() {
  if (!FLOWISE_SEARCH_URL || !FLOWISE_CONVERSATION_URL) {
    console.log("Flowise is disabled. The app uses its saved product catalog.");
    return;
  }
  console.log("Testing Flowise API Connection...\n");

  // Test 1: Health check
  console.log("1. Testing server health...");
  try {
    const healthUrl = new URL("/api/v1/ping", FLOWISE_SEARCH_URL);
    const healthRes = await fetch(healthUrl, { method: "HEAD" });
    console.log(`   ✓ Server is reachable (status: ${healthRes.status})`);
  } catch (error) {
    console.log(`   ✗ Server health check failed: ${error.message}`);
    return;
  }

  // Test 2: Search mode endpoint
  console.log("\n2. Testing Search Mode endpoint...");
  try {
    const searchRes = await fetch(FLOWISE_SEARCH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: "Test: Find me a Samsung phone under R5000"
      })
    });

    if (searchRes.ok) {
      const searchData = await searchRes.json();
      console.log(`   ✓ Search endpoint working (status: ${searchRes.status})`);
      console.log(`   Response preview: ${JSON.stringify(searchData).substring(0, 150)}...`);
    } else {
      const errorText = await searchRes.text();
      console.log(`   ✗ Search endpoint failed (status: ${searchRes.status})`);
      console.log(`   Error: ${errorText.substring(0, 200)}`);
    }
  } catch (error) {
    console.log(`   ✗ Search endpoint error: ${error.message}`);
  }

  // Test 3: Conversation mode endpoint
  console.log("\n3. Testing Conversation Mode endpoint...");
  try {
    const convRes = await fetch(FLOWISE_CONVERSATION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: "Test: Hello, can you help me?"
      })
    });

    if (convRes.ok) {
      const convData = await convRes.json();
      console.log(`   ✓ Conversation endpoint working (status: ${convRes.status})`);
      console.log(`   Response preview: ${JSON.stringify(convData).substring(0, 150)}...`);
    } else {
      const errorText = await convRes.text();
      console.log(`   ✗ Conversation endpoint failed (status: ${convRes.status})`);
      console.log(`   Error: ${errorText.substring(0, 200)}`);
    }
  } catch (error) {
    console.log(`   ✗ Conversation endpoint error: ${error.message}`);
  }

  console.log("\n✅ Connection test complete!");
}

testFlowiseConnection().catch(error => {
  console.error("Test failed:", error);
  process.exit(1);
});
