import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { DataserviceService } from '../../../../service/dataservice.service';

@Component({
  selector: 'app-bus-booking-form',
  templateUrl: './bus-booking-form.component.html',
  styleUrl: './bus-booking-form.component.css'
})
export class BusBookingFormComponent {
@Input() selectedseat:number[]=[]
@Input() seatprice:number=0
@Input()routedetails :any
@Input() busid:string =''
@Input() busarrivaltime: number=0
@Input() busdeparturetime: number=0
@Input() operatorname:string=''
passdetails:{name:string,age:string,gender:string}[]=[]
passemail:string=''
passphn:string=''
passisbuisness:boolean=false
passinsurance:boolean=false
sendupdates:boolean=false
passiscovid:boolean=false
// validation message (an English key + values; the template translates it, so it also changes if the language is switched)
errorMessage:string=''
errorParams:any={}
constructor(private router:Router, private dataservice:DataserviceService){}



handlePassGender(event: Event, index: number): void {
  const target = event.target as HTMLInputElement;
  if (!this.passdetails[index]) {
    // If not, initialize it with default values
    this.passdetails[index] = { name: '', age: '', gender: '' };
  }
  this.passdetails[index].gender = target.value;
}

handlePassName(event: Event, index: number): void {
  const target = event.target as HTMLInputElement;
  if (!this.passdetails[index]) {
    // If not, initialize it with default values
    this.passdetails[index] = { name: '', age: '', gender: '' };
  }
  this.passdetails[index].name = target.value;
}

handlePassAge(event: Event, index: number): void {
  const target = event.target as HTMLInputElement;
  if (!this.passdetails[index]) {
    // If not, initialize it with default values
    this.passdetails[index] = { name: '', age: '', gender: '' };
  }
  this.passdetails[index].age = target.value;
}

private fail(message:string, params:any={}):void{
  this.errorMessage=message
  this.errorParams=params
}

// returns true when everything is filled in correctly
private validate():boolean{
  this.errorMessage=''
  for(let i=0;i<this.selectedseat.length;i++){
    const p=this.passdetails[i]
    const n=i+1
    if(!p || !p.name || p.name.trim().length<2){ this.fail('Please enter the name of passenger {n}.',{n}); return false }
    if(!p.gender){ this.fail('Please choose the gender of passenger {n}.',{n}); return false }
    const age=Number(p.age)
    if(!p.age || isNaN(age) || age<1 || age>120){ this.fail('Please enter a valid age (1 to 120) for passenger {n}.',{n}); return false }
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.passemail||'')){ this.fail('Please enter a valid email address.'); return false }
  if(!/^[0-9]{10}$/.test(String(this.passphn||''))){ this.fail('Please enter a valid 10-digit phone number.'); return false }
  return true
}

handleproceedtopay():void{
  if(!this.validate()) return
  const routeParams={
    operatorname:this.operatorname, 
    selectedseat:this.selectedseat,
    passemail:this.passemail,
    passphn:this.passphn,
    passiscoviddonate:this.passiscovid,
    passisbuisness:this.passisbuisness,
    passinsurance:this.passinsurance,
    seatprice:this.seatprice,
    busid:this.busid,
    busarrivaltime:this.busarrivaltime,
    busdeparturetime:this.busdeparturetime
  };

  this.dataservice.passobj(this.passdetails)
  this.dataservice.sendobj(this.routedetails)
  this.router.navigate(['/payment',routeParams])
}
}
