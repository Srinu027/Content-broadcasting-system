const fs = require('fs');

try {
  const thunderData = JSON.parse(fs.readFileSync('./thunder-tests/thunderCollection.json', 'utf8'))[0];

  const postmanData = {
    info: {
      name: thunderData.colName,
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
    },
    item: []
  };

  const foldersMap = {};
  if (thunderData.folders) {
    // Sort folders by sortNum
    thunderData.folders.sort((a, b) => a.sortNum - b.sortNum).forEach(f => {
      const folder = { name: f.name, item: [] };
      foldersMap[f._id] = folder;
      postmanData.item.push(folder);
    });
  }

  // Sort requests
  const sortedRequests = [...thunderData.requests].sort((a, b) => a.sortNum - b.sortNum);

  sortedRequests.forEach(r => {
    const req = {
      name: r.name,
      request: {
        method: r.method,
        header: r.headers ? r.headers.map(h => ({ key: h.name, value: h.value })) : [],
        url: r.url
      }
    };

    if (r.body && r.body.type !== 'none') {
      if (r.body.type === 'json') {
        req.request.body = {
          mode: 'raw',
          raw: r.body.raw,
          options: { raw: { language: "json" } }
        };
      } else if (r.body.type === 'formdata') {
        req.request.body = {
          mode: 'formdata',
          formdata: r.body.form.map(f => ({
            key: f.name,
            value: f.value,
            type: f.type === 'file' ? 'file' : 'text'
          }))
        };
      }
    }

    if (r.containerId && foldersMap[r.containerId]) {
      foldersMap[r.containerId].item.push(req);
    } else {
      postmanData.item.push(req);
    }
  });

  fs.writeFileSync('./postman_collection.json', JSON.stringify(postmanData, null, 2));
  console.log("Converted successfully to postman_collection.json");
} catch (e) {
  console.error("Error during conversion:", e.message);
}
