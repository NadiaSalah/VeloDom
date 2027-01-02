// Independent characterization only. This is not an app timing/benchmark run.
const {chromium}=await import('playwright').catch(()=>import('../../../node_modules/playwright/index.mjs'));
const {default:binary}=await import('@sparticuz/chromium');
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args,headless:true});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const cdp=await page.context().newCDPSession(page);
  await page.goto('data:text/html,<h1>hint probe</h1>');
  await cdp.send('Network.enable');
  const results=[];
  const probe=async(name,params)=>{
    await cdp.send('Network.emulateNetworkConditions',params);
    await page.waitForTimeout(150);
    const hints=await page.evaluate(()=>{
      const c=navigator.connection;
      return {available:!!c,effectiveType:c?.effectiveType,rtt:c?.rtt,downlink:c?.downlink,saveData:c?.saveData,hardwareConcurrency:navigator.hardwareConcurrency,deviceMemory:navigator.deviceMemory};
    });
    results.push({name,params,hints});
  };
  await probe('fast',{offline:false,latency:10,downloadThroughput:6250000,uploadThroughput:6250000,connectionType:'wifi'});
  await probe('medium',{offline:false,latency:60,downloadThroughput:1000000,uploadThroughput:250000,connectionType:'cellular4g'});
  await probe('constrained',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'});
  await probe('restored',{offline:false,latency:60,downloadThroughput:1000000,uploadThroughput:250000,connectionType:'cellular4g'});
  console.log(JSON.stringify({chromium:browser.version(),results},null,2));
} finally {await browser.close();}
