import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { StudyNavigationService } from '../study-navigation/study-navigation.service';
import { Move, Position, Titled } from '../../chess-logic/models';

@Component({
  selector: 'app-titled',
  templateUrl: './titled.component.html',
  styleUrls: ['./titled.component.css']
})
export class TitledComponent  implements OnChanges  {
  @Input() data:Titled|null = null;
  @Input() canEdit = false;
  editing: boolean = false;
  title: string = ""
  constructor(){

  }

  doubleClickEnable = false;
  edit(){

    this.editing = !this.editing && this.canEdit;
  }

  
  ngOnChanges(changes: SimpleChanges) {
    if (changes['data'] && this.data) {
      this.title = this.data.title;   // or whatever field you want
    }
  }

  commit(){
    if(this.title != this.data?.title){
      if(this.data){
        this.data.isDirty = true;
        this.data.title = this.title;
      }
    }
    this.editing = false;
  }
}
