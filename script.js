
// Smart Toolbox - Main JavaScript

// 1. Open Tool Function
function openTool(toolName) {

    switch (toolName) {

        case "calculator":
            alert("Calculator is coming soon!");
            break;

        case "notes":
            alert("Notes is coming soon!");
            break;

        case "converter":
            alert("Unit Converter is coming soon!");
            break;

        case "password":
            alert("Password Generator is coming soon!");
            break;

        case "percentage":
            alert("Percentage Calculator is coming soon!");
            break;

        case "stopwatch":
            alert("Stopwatch is coming soon!");
            break;

        default:
            alert("Tool not found!");
    }
}

// 2. App Start Message
console.log("Smart Toolbox is ready!");

// 3. Show Current Year
const currentYear = new Date().getFullYear();

console.log("Current Year: " + currentYear);
