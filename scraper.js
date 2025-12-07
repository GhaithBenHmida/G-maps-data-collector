import puppeteer from "puppeteer";
import fs, { truncateSync } from "fs";

async function run() {
  let i;
  let l;
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ["--start-maximized", "--lang=en-US"],
  });

  const page = await browser.newPage();
  await page.setExtraHTTPHeaders({ "Accept-Language": "en-US" });

  console.log("Opening website...");
  await page.goto("https://www.google.com/maps", {
    waitUntil: "networkidle2",
  });

  await page.type("#searchboxinput", "coffe, sokra  ");
  await page.keyboard.press("Enter");

  const parentDiv = ".m6QErb.DxyBCb.kA9KIf.dS8AEf.XiKgde.ecceSd";
  const articleClass = "article";
  await page.waitForSelector(parentDiv, { timeout: 10000 });
  console.log("sidebar found");

  await new Promise((resolve) => setTimeout(resolve, 2500));

  const finalClass = ".PbZDve";
  i = 0;
  l = 0;
  let bigData = [];
  let arts;
  while (i <= l) {
    arts = await page.$$(`[role="${articleClass}"]`);
    if (arts.length > 0) {
      if (l == arts.length) {
        await new Promise((resolve) => setTimeout(resolve, 1400));
        arts = await page.$$(`[role="${articleClass}"]`);
      }
      l = arts.length;
      try {
        await arts[i].click();
        i++;
      } catch (error) {
        i++;
        continue;
      }
    } else {
      done = true;
      console.log("No elements found matching the selector.");
    }

    try {
      await page.waitForSelector(finalClass, { timeout: 800 });
      i = l + 10;
    } catch (error) {
      const nameClass = ".DUwDvf.lfPIob";
      const infoClass = ".rogA2c";
      await page.waitForSelector(infoClass, { timeout: 5000 });
      const nameDiv = await page.$$(nameClass);
      const name = await nameDiv[0].evaluate((el) => el.textContent.trim());
      console.log(name);
      let data = {
        name: name,
        adress: "",
        phone: "",
        email: "",
        links: [],
      };
      const infos = await page.$$(infoClass);
      for (let i = 0; i < infos.length; i++) {
        const el = infos[i];
        const text = await el.evaluate((node) =>
          (node.textContent || "").trim()
        );
        console.log("info text:", text);
        if (i == 0) {
          data.adress = text;
        } else {
          data = addData(data, text);
        }
      }
      console.log(data);

      const linksClass = ".CsEnBe";
      try {
        await page.waitForSelector(linksClass, { timeout: 50 });
        const links = await page.$$(linksClass);
        for (let i = 0; i < links.length; i++) {
          const el = links[i];
          const text = await el.evaluate((node) => node.href || "");
          console.log("info text:", text);
          if (text !== "") {
            data.links.push(text);
          }
        }
      } catch (error) {
        data.links.push("none");
      }
      bigData.push(data);
      fs.writeFileSync(
        "articles.json",
        JSON.stringify(bigData, null, 2),
        "utf-8"
      );
      console.log("collected data");
      console.log(bigData.length);
    }
  }

  function addData(d, snippet) {
    const phoneRegex = /^[\d\s\-\+\(\)]+$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const urlRegex = /^https?:\/\//;

    if (urlRegex.test(snippet)) {
      if (!snippet.includes("business")) {
        d.links.push(snippet);
      }
    } else if (
      phoneRegex.test(snippet) &&
      snippet.replace(/\D/g, "").length >= 8
    ) {
      d.phone += snippet + " ";
    } else if (emailRegex.test(snippet)) {
      d.email += snippet + " ";
    }
    return d;
  }

  //ta3m pause
  await new Promise((resolve) => setTimeout(resolve, 2500));
  await browser.close();
}

run();
