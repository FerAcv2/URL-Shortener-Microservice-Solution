
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();
const mongoose = require('mongoose');
const dns = require('dns');
const urlParser = require('url'); 


mongoose.connect(process.env.MONGO_URI, { 
});

const urlSchema = new mongoose.Schema({
  original_url: { type: String, required: true },
  short_url: { type: Number, required: true }
});

const Url = mongoose.model('Url', urlSchema); 

const port = process.env.PORT || 3000;

app.use(cors());

app.use('/public', express.static(`${process.cwd()}/public`));

app.use(express.urlencoded({ extended: false }));

app.get('/', function(req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

app.post('/api/shorturl', (req, res) => {
  const originalUrl = req.body.url;
  
  let hostname;
  
  try {
    const parsedUrl = new urlParser.URL(originalUrl);
    hostname = parsedUrl.hostname;
  } catch (err) {
    
    return res.json({ error: 'invalid url' });
  }

  dns.lookup(hostname, async (err, address, family) => {
   
    if (err || !address) {
      return res.json({ error: 'invalid url' });
    }

    
    try {
      let foundUrl = await Url.findOne({ original_url: originalUrl });

      if (foundUrl) {
          return res.json({
          original_url: foundUrl.original_url,
          short_url: foundUrl.short_url
        });
      } else {
        
        const lastUrl = await Url.findOne().sort({ short_url: -1 });
        const newShortUrl = lastUrl ? lastUrl.short_url + 1 : 1; 
       
        const newUrl = new Url({
          original_url: originalUrl,
          short_url: newShortUrl
        });

        await newUrl.save();
        
        return res.json({
          original_url: newUrl.original_url,
          short_url: newUrl.short_url
        });
      }
    } catch (dbError) {
      console.error(dbError);
      return res.json({ error: 'Database error' });
    }
  });
});


app.get('/api/shorturl/:short_url', async (req, res) => {
  const shortUrlId = req.params.short_url;

  const idNumber = parseInt(shortUrlId);
  if (isNaN(idNumber)) {
    return res.json({ error: 'Wrong format or ID not found' });
  }

  try {
    const foundUrl = await Url.findOne({ short_url: idNumber });

    if (foundUrl) {
      
      return res.redirect(foundUrl.original_url);
    } else {
      
      return res.json({ error: 'No short url found for given input' });
    }
  } catch (err) {
    console.error(err);
    return res.json({ error: 'Database error' });
  }
});


app.listen(port, function() {
  console.log(`Listening on port ${port}`);
});