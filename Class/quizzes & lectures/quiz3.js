let answer = "A"
function foo() {
  answer += "B"
  setTimeout( ()=>{answer += "C"} , 900);
}
answer += "D"
setTimeout( ()=>{answer += "E"} , 1000);
answer += "F"
setTimeout(foo , 500);

// do this at the end.
setTimeout( ()=>{console.log(answer)}, 2000);