TypeScript and Electron Project Setup
I’m using Node 12 and VS Code as my editor (for the record). But most of what I am about to explain will work regardless of which editor you are using.

The first thing you want to do is to initialize your project using

Package.JSON
npm init

Just walk through the prompts and answer the questions. There isn’t much in the initialization process that will make any difference to what we are going to do, we need the resulting package.json file to store the package references we will install.

Next, install electron. You’ll want to do this globally and as part of your DEV environment.

npm install -g electron

And then use link to make it part of your local environment

npm link electron

and then install the types for electron

npm install --save-dev @types/electron
TypeScript

Next, you’ll need to setup TypeScript. For this, you’ll need a tsconfig.json file in your root. I’ll give you the file you’ll need here:


The thing that drove me crazy for several hours when I originally did this in WebStorm is that you also need to configure your editor to see this. VS Code seems to be able to locate the file without any trouble. I’ll leave that step for you because it will depend on which editor you are using.

The Electron Shell with TypeScript
Now comes the fun part. The normal code for creating the shell for an Electron application in JavaScript normally looks something like this:


The trick we want to perform is to create a TypeScript class that does essentially the same thing but using TypeScript syntax.

Get Dave Bush’s stories in your inbox
Join Medium for free to get updates from this writer.

Enter your email
Subscribe

Remember me for faster sign in

As you can see from the code above, there are a lot of variables that we are hanging on to. And since this is a desktop application, like most desktop applications, our entry class is going to need a static entry method. In fact, to work reliably, the whole class is going to need to be static.

Start by creating a Main class. Each of the event handlers will be a static function that is initialized when we call the main method. And to keep things clean we are going to inject the Electron stuff into the class via the main() method rather than having the class create those dependencies. This will make everything more testable.

The class we end up with looks like this:


To finish this up, we create an App.ts file that calls this class.


Compiling to JavaScript
You’ll need to compile the TypeScript into JavaScript so that Electron will be able to run your files. But before we do this, let’s install typescript locally so the version we use for this project only impacts this project.

npm install --save-dev typescript
Now, go into your package.json file and look for the scripts section and add a script called build that calls typescript:

"scripts": {
  "build": "./node_modules/.bin/tsc",
  "test": "echo \"Error: no test specified\" && exit 1"
},
And now you can build using

npm run build
And now we run using electron passing App.js as the file to run.

electron app.js

And, once you have your TypeScript code compiled down to JavaScript, all of the existing articles about how you would create a binary file for the various platforms apply. So I won’t bother to cover that here.

Production Ready
You’ll notice that compiling our TypeScript files by simply typing tsc places all of the JS files in the same directory as our TS files. If we modify the tsconfig.json file to include

"outDir": "dist"

As part of the compilerOptions block, all of our JS files will be placed in the dist directory hanging off the root. This will keep your directory structure cleaner. Just remember that when you want to run the electron command, you’ll need to run app.js from the dist directory

electron dist/app.js

Did I miss a step? Let me know in the comments below.


import { BrowserWindow } from 'electron';

export default class Main {
    static mainWindow: Electron.BrowserWindow;
    static application: Electron.App;
    static BrowserWindow;
    private static onWindowAllClosed() {
        if (process.platform !== 'darwin') {
            Main.application.quit();
        }
    }

    private static onClose() {
        // Dereference the window object. 
        Main.mainWindow = null;
    }

    private static onReady() {
        Main.mainWindow = new Main.BrowserWindow({ width: 800, height: 600 });
        Main.mainWindow
            .loadURL('file://' + __dirname + '/index.html');
        Main.mainWindow.on('closed', Main.onClose);
    }

    static main(app: Electron.App, browserWindow: typeof BrowserWindow) {
        // we pass the Electron.App object and the  
        // Electron.BrowserWindow into this function 
        // so this class has no dependencies. This 
        // makes the code easier to write tests for 
        Main.BrowserWindow = browserWindow;
        Main.application = app;
        Main.application.on('window-all-closed', Main.onWindowAllClosed);
        Main.application.on('ready', Main.onReady);
    }
}

import { app, BrowserWindow } from 'electron';
import Main from './main';

Main.main(app, BrowserWindow);



const electron = require('electron'); 

// Module to control application life. 
const app = electron.app; 

// Module to create native browser window. 
const BrowserWindow = electron.BrowserWindow; 

// Keep a global reference of the window object,  
// if you don't, the window will be closed automatically 
// when the JavaScript object is garbage collected. 
var mainWindow = null; 

// Quit when all windows are closed. 
app.on('window-all-closed', function() 
{ 
  // On OS X it is common for applications and their 
  // menu barto stay active until the user quits  
  // explicitly with Cmd + Q if (process.platform != 'darwin') 
  { 
    app.quit(); 
  } 
}); 

// This method will be called when Electron has finished 
// initialization and is ready to create browser windows. 
app.on('ready', function() { 
  // Create the browser 
  window. mainWindow = new BrowserWindow({width: 800, height: 600}); 
  
  // and load the index.html of the app. 
  mainWindow.loadURL('file://' + __dirname + '/index.html'); 
  
  // Open the DevTools. 
  // mainWindow.webContents.openDevTools(); 
  
  // Emitted when the window is closed. 
  mainWindow.on('closed', function() { 
    // Dereference the window object, usually you 
    // would store windows in an array if your 
    // app supports multi windows, this is the time 
    // when you should delete the corresponding element. 
    mainWindow = null; 
  }); 
});


{ 
  "compilerOptions": {
    "target": "es5",
    "module": "commonjs",
    "moduleResolution": "node",
    "sourceMap": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "removeComments": false,
    "noImplicitAny": false
  },
  "exclude": [ "node_modules" ] 
}

