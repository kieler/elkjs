/*
 *  Copyright 2014 Alexey Andreev.
 *
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *
 *       http://www.apache.org/licenses/LICENSE-2.0
 *
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */
package org.teavm.classlib.java.util;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import java.util.ArrayList;
import java.util.List;
import org.junit.Test;

public class TAbstractListTest {
    @Test
    public void addKeepsFollowingElementVisible() {
        var list = new MutableList();
        var iterator = list.listIterator();
        iterator.add("inserted");

        assertTrue(iterator.hasNext());
        assertEquals("original", iterator.next());
    }

    @Test
    public void addRejectsExternalChange() {
        var list = new MutableList();
        var iterator = list.listIterator();
        list.add(0, "external");

        assertThrows(TConcurrentModificationException.class, () -> iterator.add("inserted"));
        assertEquals(2, list.size());
    }

    private static final class MutableList extends TAbstractList<String> {
        private final List<String> contents = new ArrayList<>(List.of("original"));

        @Override
        public String get(int index) {
            return contents.get(index);
        }

        @Override
        public int size() {
            return contents.size();
        }

        @Override
        public void add(int index, String element) {
            contents.add(index, element);
            modCount++;
        }
    }
}
